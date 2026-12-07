/**
 * Orders API 핸들러
 * 주문 CRUD 및 주문 항목 관리
 */

import { Hono } from 'hono';
import { AppType } from '../../types';
import { requireAuth } from '../../middleware/auth';

const orders = new Hono<AppType>();

// orders 표의 status 열이 받는 값(CHECK 제약)
const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'completed', 'cancelled', 'refunded'];

type OrderAuth = { userId: string; isAdmin: boolean };

/** 로그인한 사용자 정보. 사용자 ID 가 없으면 null 이다. */
function orderAuth(auth: { userId: string | null; isAdmin: boolean } | null | undefined): OrderAuth | null {
  return auth?.userId ? { userId: auth.userId, isAdmin: auth.isAdmin } : null;
}

/** 주문 하나를 찾는다. 관리자는 모든 주문을, 그 밖의 사용자는 본인 주문만 찾을 수 있다. */
async function findOrder(db: D1Database, id: string, auth: OrderAuth): Promise<Order | null> {
  if (auth.isAdmin) {
    return db.prepare('SELECT * FROM orders WHERE id = ?').bind(id).first<Order>();
  }
  return db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').bind(id, auth.userId).first<Order>();
}

/** 주문번호. 기존 주문과 같은 모양(ORD-날짜-시각-끝자리)으로 만든다. */
export function orderNumber(nowIso: string, orderId: string): string {
  const stamp = nowIso.replace(/[-:T]/g, '').slice(0, 14);
  return `ORD-${stamp.slice(0, 8)}-${stamp.slice(8)}-${orderId.slice(0, 4).toUpperCase()}`;
}

// 주문 타입 정의
interface Order {
  id: string;
  user_id: string;
  status: 'pending' | 'confirmed' | 'processing' | 'completed' | 'cancelled' | 'refunded';
  total_amount: number;
  currency: string;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

interface OrderItem {
  id: string;
  order_id: string;
  service_id: string;
  package_id: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: string;
}

// GET /api/v1/orders - 주문 목록 조회
orders.get('/', requireAuth, async (c) => {
  const db = c.env.DB;
  const auth = orderAuth(c.get('auth'));
  if (!auth) {
    return c.json({ error: '인증이 필요합니다' }, 401);
  }

  const { status, limit, offset } = c.req.query();

  try {
    // 관리자는 모든 주문을, 그 밖의 사용자는 본인 주문만 본다
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (!auth.isAdmin) {
      conditions.push('user_id = ?');
      params.push(auth.userId);
    }
    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }

    let sql = 'SELECT * FROM orders';
    if (conditions.length > 0) {
      sql += ` WHERE ${conditions.join(' AND ')}`;
    }

    sql += ' ORDER BY created_at DESC';

    const limitNum = parseInt(limit as string) || 20;
    const offsetNum = parseInt(offset as string) || 0;
    sql += ` LIMIT ? OFFSET ?`;
    params.push(limitNum, offsetNum);

    const result = await db.prepare(sql).bind(...params).all<Order>();

    // 각 주문의 항목 조회
    const ordersWithItems = await Promise.all(
      (result.results || []).map(async (order) => {
        const items = await db
          .prepare(`
            SELECT oi.*, s.title as service_name, s.slug as service_slug
            FROM order_items oi
            LEFT JOIN services s ON oi.service_id = s.id
            WHERE oi.order_id = ?
          `)
          .bind(order.id)
          .all();
        return { ...order, items: items.results || [] };
      })
    );

    return c.json({
      data: ordersWithItems,
      meta: {
        total: result.results?.length || 0,
        limit: limitNum,
        offset: offsetNum,
      },
    });
  } catch (error) {
    console.error('[Orders API] 목록 조회 오류:', error);
    return c.json({ error: '주문 목록을 조회할 수 없습니다' }, 500);
  }
});

// GET /api/v1/orders/:id - 주문 상세 조회
orders.get('/:id', requireAuth, async (c) => {
  const db = c.env.DB;
  const auth = orderAuth(c.get('auth'));
  if (!auth) {
    return c.json({ error: '인증이 필요합니다' }, 401);
  }
  const { id } = c.req.param();

  try {
    const order = await findOrder(db, id, auth);

    if (!order) {
      return c.json({ error: '주문을 찾을 수 없습니다' }, 404);
    }

    // 주문 항목 조회
    const items = await db
      .prepare(`
        SELECT oi.*, s.title as service_name, s.slug as service_slug, s.image_url
        FROM order_items oi
        LEFT JOIN services s ON oi.service_id = s.id
        WHERE oi.order_id = ?
      `)
      .bind(id)
      .all();

    // 결제 정보 조회
    const payment = await db
      .prepare('SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC LIMIT 1')
      .bind(id)
      .first();

    return c.json({
      data: {
        ...order,
        items: items.results || [],
        payment,
      },
    });
  } catch (error) {
    console.error('[Orders API] 상세 조회 오류:', error);
    return c.json({ error: '주문을 조회할 수 없습니다' }, 500);
  }
});

// POST /api/v1/orders - 주문 생성
orders.post('/', requireAuth, async (c) => {
  const db = c.env.DB;
  const auth = orderAuth(c.get('auth'));
  if (!auth) {
    return c.json({ error: '인증이 필요합니다' }, 401);
  }

  try {
    const body = await c.req.json();
    const { items, notes } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return c.json({ error: '주문 항목이 필요합니다' }, 400);
    }

    const now = new Date().toISOString();
    const orderId = crypto.randomUUID();

    // 총 금액 계산 및 항목 검증
    let totalAmount = 0;
    const validatedItems = [];

    for (const item of items) {
      const service = await db
        .prepare('SELECT * FROM services WHERE id = ? AND status = ?')
        .bind(item.service_id, 'active')
        .first<{ id: string; price: number; title: string }>();

      if (!service) {
        return c.json({ error: `서비스를 찾을 수 없습니다: ${item.service_id}` }, 400);
      }

      const quantity = item.quantity || 1;
      const unitPrice = service.price;
      const itemTotal = unitPrice * quantity;
      totalAmount += itemTotal;

      validatedItems.push({
        id: crypto.randomUUID(),
        order_id: orderId,
        service_id: service.id,
        package_id: item.package_id || null,
        name: service.title,
        quantity,
        unit_price: unitPrice,
        total_price: itemTotal,
        created_at: now,
      });
    }

    // 주문 생성
    await db
      .prepare(`
        INSERT INTO orders (id, order_number, user_id, status, total_amount, final_amount, currency, notes, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(orderId, orderNumber(now, orderId), auth.userId, 'pending', totalAmount, totalAmount, 'KRW', notes || null, now, now)
      .run();

    // 주문 항목 생성
    for (const item of validatedItems) {
      await db
        .prepare(`
          INSERT INTO order_items (id, order_id, service_id, package_id, name, service_title, quantity, unit_price, total_price, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(
          item.id,
          item.order_id,
          item.service_id,
          item.package_id,
          item.name,
          item.name,
          item.quantity,
          item.unit_price,
          item.total_price,
          item.created_at
        )
        .run();
    }

    const order = await db
      .prepare('SELECT * FROM orders WHERE id = ?')
      .bind(orderId)
      .first<Order>();

    return c.json({
      data: {
        ...order,
        items: validatedItems,
      },
    }, 201);
  } catch (error) {
    console.error('[Orders API] 생성 오류:', error);
    return c.json({ error: '주문을 생성할 수 없습니다' }, 500);
  }
});

// PATCH /api/v1/orders/:id - 주문 상태 업데이트
orders.patch('/:id', requireAuth, async (c) => {
  const db = c.env.DB;
  const auth = orderAuth(c.get('auth'));
  if (!auth) {
    return c.json({ error: '인증이 필요합니다' }, 401);
  }
  const { id } = c.req.param();

  try {
    const body = await c.req.json();
    const { status, payment_method, notes } = body;

    // 상태와 결제 수단은 관리자만 바꾼다. 주문한 사람이 직접 '확정'으로 바꿀 수 있으면 안 된다.
    if ((status !== undefined || payment_method !== undefined) && !auth.isAdmin) {
      return c.json({ error: '관리자 권한이 필요합니다' }, 403);
    }
    if (status !== undefined && !ORDER_STATUSES.includes(status)) {
      return c.json({ error: '주문 상태가 올바르지 않습니다' }, 400);
    }

    // 주문 확인
    const order = await findOrder(db, id, auth);

    if (!order) {
      return c.json({ error: '주문을 찾을 수 없습니다' }, 404);
    }

    const now = new Date().toISOString();
    const updates: string[] = ['updated_at = ?'];
    const values: (string | number | null)[] = [now];

    if (status !== undefined) {
      updates.push('status = ?');
      values.push(status);
      if (status === 'completed') {
        updates.push('completed_at = ?');
        values.push(now);
      }
      if (status === 'cancelled') {
        updates.push('cancelled_at = ?');
        values.push(now);
      }
    }
    if (payment_method !== undefined) {
      updates.push('payment_method = ?');
      values.push(payment_method);
    }
    if (notes !== undefined) {
      updates.push('notes = ?');
      values.push(notes);
    }

    values.push(id);

    await db
      .prepare(`UPDATE orders SET ${updates.join(', ')} WHERE id = ?`)
      .bind(...values)
      .run();

    const updatedOrder = await db
      .prepare('SELECT * FROM orders WHERE id = ?')
      .bind(id)
      .first<Order>();

    return c.json({ data: updatedOrder });
  } catch (error) {
    console.error('[Orders API] 업데이트 오류:', error);
    return c.json({ error: '주문을 업데이트할 수 없습니다' }, 500);
  }
});

// DELETE /api/v1/orders/:id - 주문 취소
orders.delete('/:id', requireAuth, async (c) => {
  const db = c.env.DB;
  const auth = orderAuth(c.get('auth'));
  if (!auth) {
    return c.json({ error: '인증이 필요합니다' }, 401);
  }
  const { id } = c.req.param();

  try {
    const order = await findOrder(db, id, auth);

    if (!order) {
      return c.json({ error: '주문을 찾을 수 없습니다' }, 404);
    }

    if (order.status !== 'pending') {
      return c.json({ error: '대기 중인 주문만 취소할 수 있습니다' }, 400);
    }

    const now = new Date().toISOString();
    await db
      .prepare('UPDATE orders SET status = ?, cancelled_at = ?, updated_at = ? WHERE id = ?')
      .bind('cancelled', now, now, id)
      .run();

    return c.json({ success: true });
  } catch (error) {
    console.error('[Orders API] 취소 오류:', error);
    return c.json({ error: '주문을 취소할 수 없습니다' }, 500);
  }
});

export default orders;
