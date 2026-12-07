/**
 * Cart API 핸들러
 * 장바구니 CRUD 관리
 *
 * 운영 표 구조: 사용자마다 carts 한 행(장바구니)이 있고, 담은 상품은 cart_items 에 한 행씩 들어간다.
 * API 가 주고받는 항목 id 는 cart_items.id 다. carts.items(JSON) 열은 쓰지 않는다.
 */

import { Hono } from 'hono';
import { AppType } from '../../types';
import { requireAuth } from '../../middleware/auth';
import { orderNumber } from './orders';

const cart = new Hono<AppType>();

// 장바구니 항목(cart_items) 행
interface CartItemRow {
  id: string;
  cart_id: string;
  service_id: string | null;
  package_id: string | null;
  quantity: number;
  price: number;
  created_at: string;
  updated_at: string;
}

/** 로그인한 사용자 ID. 없으면 null 이다. */
function userIdOf(auth: { userId: string | null } | null | undefined): string | null {
  return auth?.userId ?? null;
}

/** 수량은 1 이상의 정수만 받는다. */
function validQuantity(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1;
}

/** 사용자의 장바구니 id. 없으면 만든다. 예전 데이터처럼 여러 개면 가장 최근 것을 쓴다. */
async function ensureCart(db: D1Database, userId: string, now: string): Promise<string> {
  const existing = await db
    .prepare('SELECT id FROM carts WHERE user_id = ? ORDER BY created_at DESC LIMIT 1')
    .bind(userId)
    .first<{ id: string }>();
  if (existing) return existing.id;

  const id = crypto.randomUUID();
  await db
    .prepare('INSERT INTO carts (id, user_id, created_at, updated_at) VALUES (?, ?, ?, ?)')
    .bind(id, userId, now, now)
    .run();
  return id;
}

/** 사용자의 장바구니 합계 금액(carts.total_amount)을 항목에서 다시 계산한다. */
function refreshTotals(db: D1Database, userId: string, now: string): D1PreparedStatement {
  return db
    .prepare(`
      UPDATE carts
      SET total_amount = (SELECT COALESCE(SUM(price * quantity), 0) FROM cart_items WHERE cart_id = carts.id),
          updated_at = ?
      WHERE user_id = ?
    `)
    .bind(now, userId);
}

/** 사용자 본인의 장바구니 항목 하나를 찾는다. */
function findOwnItem(db: D1Database, itemId: string, userId: string): Promise<CartItemRow | null> {
  return db
    .prepare(`
      SELECT ci.*
      FROM cart_items ci
      INNER JOIN carts c ON ci.cart_id = c.id
      WHERE ci.id = ? AND c.user_id = ?
    `)
    .bind(itemId, userId)
    .first<CartItemRow>();
}

/** 상품 단가. 패키지를 골랐으면 그 패키지 가격, 아니면 서비스 가격이다. 패키지가 그 서비스 것이 아니면 null 이다. */
async function unitPrice(
  db: D1Database,
  service: { id: string; price: number },
  packageId: string | null
): Promise<number | null> {
  if (!packageId) return service.price;
  const pkg = await db
    .prepare('SELECT price FROM service_packages WHERE id = ? AND service_id = ?')
    .bind(packageId, service.id)
    .first<{ price: number | null }>();
  if (!pkg) return null;
  return pkg.price ?? service.price;
}

// GET /api/v1/cart - 장바구니 조회
cart.get('/', requireAuth, async (c) => {
  const db = c.env.DB;
  const userId = userIdOf(c.get('auth'));
  if (!userId) {
    return c.json({ error: '인증이 필요합니다' }, 401);
  }

  try {
    const result = await db
      .prepare(`
        SELECT
          ci.id, ci.cart_id, ci.service_id, ci.package_id, ci.quantity, ci.price, ci.options,
          ci.created_at, ci.updated_at,
          s.title as service_name,
          s.slug as service_slug,
          s.image_url as service_image,
          s.description as service_description,
          s.status as service_status
        FROM cart_items ci
        INNER JOIN carts c ON ci.cart_id = c.id
        LEFT JOIN services s ON ci.service_id = s.id
        WHERE c.user_id = ?
        ORDER BY ci.created_at DESC
      `)
      .bind(userId)
      .all<CartItemRow & Record<string, unknown>>();

    let totalAmount = 0;
    const items = (result.results || []).map((item) => {
      const itemTotal = (item.price || 0) * (item.quantity || 1);
      totalAmount += itemTotal;
      return {
        ...item,
        service_price: item.price,
        total_price: itemTotal,
      };
    });

    return c.json({
      data: {
        items,
        total_amount: totalAmount,
        item_count: items.length,
      },
    });
  } catch (error) {
    console.error('[Cart API] 조회 오류:', error);
    return c.json({ error: '장바구니를 조회할 수 없습니다' }, 500);
  }
});

// POST /api/v1/cart - 장바구니에 항목 추가
cart.post('/', requireAuth, async (c) => {
  const db = c.env.DB;
  const userId = userIdOf(c.get('auth'));
  if (!userId) {
    return c.json({ error: '인증이 필요합니다' }, 401);
  }

  try {
    const body = await c.req.json();
    const { service_id } = body;
    const packageId: string | null = body.package_id || null;
    const quantity = body.quantity ?? 1;

    if (!service_id) {
      return c.json({ error: '서비스 ID가 필요합니다' }, 400);
    }
    if (!validQuantity(quantity)) {
      return c.json({ error: '유효한 수량이 필요합니다' }, 400);
    }

    const service = await db
      .prepare('SELECT id, price FROM services WHERE id = ? AND status = ?')
      .bind(service_id, 'active')
      .first<{ id: string; price: number }>();
    if (!service) {
      return c.json({ error: '서비스를 찾을 수 없습니다' }, 404);
    }

    const price = await unitPrice(db, service, packageId);
    if (price === null) {
      return c.json({ error: '패키지를 찾을 수 없습니다' }, 404);
    }

    const now = new Date().toISOString();
    const cartId = await ensureCart(db, userId, now);

    // 같은 서비스·패키지가 이미 있으면 수량만 늘린다
    const existing = await db
      .prepare(`
        SELECT ci.*
        FROM cart_items ci
        INNER JOIN carts c ON ci.cart_id = c.id
        WHERE c.user_id = ? AND ci.service_id = ? AND ci.package_id IS ?
      `)
      .bind(userId, service.id, packageId)
      .first<CartItemRow>();

    if (existing) {
      const newQuantity = existing.quantity + quantity;
      await db.batch([
        db.prepare('UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?').bind(newQuantity, now, existing.id),
        refreshTotals(db, userId, now),
      ]);
      return c.json({
        data: { ...existing, quantity: newQuantity, updated_at: now },
        message: '수량이 업데이트되었습니다',
      });
    }

    const id = crypto.randomUUID();
    await db.batch([
      db
        .prepare(`
          INSERT INTO cart_items (id, cart_id, service_id, package_id, quantity, price, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(id, cartId, service.id, packageId, quantity, price, now, now),
      refreshTotals(db, userId, now),
    ]);

    const item = await db.prepare('SELECT * FROM cart_items WHERE id = ?').bind(id).first<CartItemRow>();
    return c.json({ data: item }, 201);
  } catch (error) {
    console.error('[Cart API] 추가 오류:', error);
    return c.json({ error: '장바구니에 추가할 수 없습니다' }, 500);
  }
});

// POST /api/v1/cart/checkout - 장바구니 → 주문 변환 (결제는 하지 않는다)
cart.post('/checkout', requireAuth, async (c) => {
  const db = c.env.DB;
  const userId = userIdOf(c.get('auth'));
  if (!userId) {
    return c.json({ error: '인증이 필요합니다' }, 401);
  }

  try {
    // 판매 중인 서비스의 항목만 주문으로 옮긴다
    const cartItems = await db
      .prepare(`
        SELECT ci.id, ci.service_id, ci.package_id, ci.quantity, s.price as service_price, s.title as service_title
        FROM cart_items ci
        INNER JOIN carts c ON ci.cart_id = c.id
        INNER JOIN services s ON ci.service_id = s.id
        WHERE c.user_id = ? AND s.status = 'active'
        ORDER BY ci.created_at
      `)
      .bind(userId)
      .all<{ id: string; service_id: string; package_id: string | null; quantity: number; service_price: number; service_title: string }>();

    const rows = cartItems.results || [];
    if (rows.length === 0) {
      return c.json({ error: '장바구니가 비어있습니다' }, 400);
    }

    const now = new Date().toISOString();
    const orderId = crypto.randomUUID();

    // 금액은 담을 때의 가격이 아니라 지금 가격으로 다시 계산한다(주문 생성 API 와 같은 기준)
    let totalAmount = 0;
    const orderItems = [];
    for (const row of rows) {
      const price = (await unitPrice(db, { id: row.service_id, price: row.service_price }, row.package_id)) ?? row.service_price;
      const quantity = row.quantity || 1;
      const itemTotal = price * quantity;
      totalAmount += itemTotal;
      orderItems.push({
        id: crypto.randomUUID(),
        order_id: orderId,
        service_id: row.service_id,
        package_id: row.package_id,
        name: row.service_title,
        quantity,
        unit_price: price,
        total_price: itemTotal,
        created_at: now,
      });
    }

    await db.batch([
      db
        .prepare(`
          INSERT INTO orders (id, order_number, user_id, status, total_amount, final_amount, currency, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `)
        .bind(orderId, orderNumber(now, orderId), userId, 'pending', totalAmount, totalAmount, 'KRW', now, now),
      ...orderItems.map((item) =>
        db
          .prepare(`
            INSERT INTO order_items (id, order_id, service_id, package_id, name, service_title, quantity, unit_price, total_price, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `)
          .bind(item.id, item.order_id, item.service_id, item.package_id, item.name, item.name, item.quantity, item.unit_price, item.total_price, item.created_at)
      ),
      // 주문으로 옮긴 항목만 비운다
      ...rows.map((row) => db.prepare('DELETE FROM cart_items WHERE id = ?').bind(row.id)),
      refreshTotals(db, userId, now),
    ]);

    const order = await db.prepare('SELECT * FROM orders WHERE id = ?').bind(orderId).first();
    return c.json({
      data: {
        ...order,
        items: orderItems,
      },
    }, 201);
  } catch (error) {
    console.error('[Cart API] 체크아웃 오류:', error);
    return c.json({ error: '주문을 생성할 수 없습니다' }, 500);
  }
});

// PATCH /api/v1/cart/:id - 장바구니 항목 수량 업데이트
cart.patch('/:id', requireAuth, async (c) => {
  const db = c.env.DB;
  const userId = userIdOf(c.get('auth'));
  const { id } = c.req.param();
  if (!userId) {
    return c.json({ error: '인증이 필요합니다' }, 401);
  }

  try {
    const { quantity } = await c.req.json();
    if (!validQuantity(quantity)) {
      return c.json({ error: '유효한 수량이 필요합니다' }, 400);
    }

    const item = await findOwnItem(db, id, userId);
    if (!item) {
      return c.json({ error: '장바구니 항목을 찾을 수 없습니다' }, 404);
    }

    const now = new Date().toISOString();
    await db.batch([
      db.prepare('UPDATE cart_items SET quantity = ?, updated_at = ? WHERE id = ?').bind(quantity, now, id),
      refreshTotals(db, userId, now),
    ]);

    return c.json({
      data: { ...item, quantity, updated_at: now },
    });
  } catch (error) {
    console.error('[Cart API] 업데이트 오류:', error);
    return c.json({ error: '장바구니를 업데이트할 수 없습니다' }, 500);
  }
});

// DELETE /api/v1/cart/:id - 장바구니 항목 삭제
cart.delete('/:id', requireAuth, async (c) => {
  const db = c.env.DB;
  const userId = userIdOf(c.get('auth'));
  const { id } = c.req.param();
  if (!userId) {
    return c.json({ error: '인증이 필요합니다' }, 401);
  }

  try {
    const item = await findOwnItem(db, id, userId);
    if (!item) {
      return c.json({ error: '장바구니 항목을 찾을 수 없습니다' }, 404);
    }

    const now = new Date().toISOString();
    await db.batch([
      db.prepare('DELETE FROM cart_items WHERE id = ?').bind(id),
      refreshTotals(db, userId, now),
    ]);

    return c.json({ success: true });
  } catch (error) {
    console.error('[Cart API] 삭제 오류:', error);
    return c.json({ error: '장바구니 항목을 삭제할 수 없습니다' }, 500);
  }
});

// DELETE /api/v1/cart - 장바구니 전체 비우기
cart.delete('/', requireAuth, async (c) => {
  const db = c.env.DB;
  const userId = userIdOf(c.get('auth'));
  if (!userId) {
    return c.json({ error: '인증이 필요합니다' }, 401);
  }

  try {
    const now = new Date().toISOString();
    await db.batch([
      db.prepare('DELETE FROM cart_items WHERE cart_id IN (SELECT id FROM carts WHERE user_id = ?)').bind(userId),
      refreshTotals(db, userId, now),
    ]);

    return c.json({ success: true, message: '장바구니가 비워졌습니다' });
  } catch (error) {
    console.error('[Cart API] 비우기 오류:', error);
    return c.json({ error: '장바구니를 비울 수 없습니다' }, 500);
  }
});

export default cart;
