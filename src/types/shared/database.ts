/**
 * Database Types
 *
 * 이 파일은 자동 생성된 데이터베이스 스키마 타입(database-schema.types.ts)을 래핑하여
 * 애플리케이션에서 사용하기 편리한 형태로 제공합니다.
 * JSON 컬럼에 대한 구체적인 타입 정의를 포함합니다.
 *
 * @version 2.1.0 (D1 마이그레이션)
 */

import { Database as DatabaseSchema, Json } from './database-schema.types';

// 데이터베이스 테이블 타입 단축 접근자
type Tables = DatabaseSchema['public']['Tables'];
type Enums = DatabaseSchema['public']['Enums'];

// ===================================================================
// Phase 8: Services & Categories
// ===================================================================

export interface ServiceFeature {
  title: string;
  description: string;
}

export interface ServiceMetrics {
  users?: number;
  satisfaction?: number;
  time_saved_hours?: number;
  reports_generated?: number;
  avg_roi_increase?: number;
  [key: string]: number | undefined;
}

// Service 타입: JSON 필드 구체화
export interface Service extends Omit<Tables['services']['Row'], 'features' | 'images' | 'metrics' | 'status'> {
  features: ServiceFeature[] | null;
  images: string[] | null; // JSONB 배열을 문자열 배열로 매핑
  metrics: ServiceMetrics | null;
  status: 'active' | 'draft' | 'archived'; // string -> union type
}

export type ServiceCategory = Tables['service_categories']['Row'];

// ===================================================================
// Phase 9: E-commerce
// ===================================================================

export type Cart = Tables['carts']['Row'];

export type CartItem = Tables['cart_items']['Row'];

export interface Order extends Omit<Tables['orders']['Row'], 'status' | 'shipping_address'> {
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
  shipping_address: ShippingAddress | null;
}

export interface ShippingAddress {
  postcode: string;
  address: string;
  addressDetail: string;
  city?: string;
  state?: string;
}

export interface OrderItem extends Omit<Tables['order_items']['Row'], 'service_snapshot'> {
  service_snapshot: Record<string, unknown> | null;
}

export interface Payment extends Omit<Tables['payments']['Row'], 'status' | 'card_info' | 'metadata' | 'provider'> {
  status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'refunded';
  provider: 'kakao' | 'toss' | 'stripe' | 'paypal' | null;
  card_info: CardInfo | null;
  metadata: Record<string, unknown> | null;
}

interface CardInfo {
  cardType?: string;
  cardNumber?: string;
  issuer?: string;
}
export type CartInsert = Tables['carts']['Insert'];
export type CartItemInsert = Tables['cart_items']['Insert'];
export type OrderInsert = Tables['orders']['Insert'];
export type OrderItemInsert = Tables['order_items']['Insert'];
export type PaymentInsert = Tables['payments']['Insert'];
export type CartUpdate = Tables['carts']['Update'];
export type CartItemUpdate = Tables['cart_items']['Update'];
export type OrderUpdate = Tables['orders']['Update'];
export type OrderItemUpdate = Tables['order_items']['Update'];
export type PaymentUpdate = Tables['payments']['Update'];

// JOIN용 확장 타입
export interface ServiceWithCategory extends Service {
  category: ServiceCategory | null;
}

export interface CartWithItems extends Cart {
  items: (CartItem & { service: Service | null })[];
}

export interface CartItemWithService extends CartItem {
  service: Service | null;
}

export interface OrderWithItems extends Order {
  items: (OrderItem & { service: Service | null })[];
  payment: Payment | null;
}

export interface OrderItemWithService extends OrderItem {
  service: Service | null;
}
