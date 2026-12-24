-- ============================================================
-- GameZone 2.0 - 006: Promo Codes, Delivery Addresses,
-- Loyalty Points, Order Idempotency & Delivery Fee
-- ============================================================

-- 1. Loyalty bonus points on profiles
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS bonus_points INTEGER NOT NULL DEFAULT 0 CHECK (bonus_points >= 0);

-- 2. Order enhancements (promo, discount, delivery fee, idempotency)
ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS promo_code TEXT,
    ADD COLUMN IF NOT EXISTS discount_amount BIGINT NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    ADD COLUMN IF NOT EXISTS delivery_fee BIGINT NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
    ADD COLUMN IF NOT EXISTS idempotency_key TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_idempotency_key
    ON public.orders(idempotency_key)
    WHERE idempotency_key IS NOT NULL;

-- 3. Promo Codes
CREATE TABLE IF NOT EXISTS public.promo_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code TEXT NOT NULL UNIQUE,
    discount_percent INTEGER NOT NULL CHECK (discount_percent >= 1 AND discount_percent <= 90),
    min_order_amount BIGINT NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    usage_count INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Active promo codes are readable" ON public.promo_codes;
CREATE POLICY "Active promo codes are readable"
    ON public.promo_codes FOR SELECT
    USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admins can manage promo codes" ON public.promo_codes;
CREATE POLICY "Admins can manage promo codes"
    ON public.promo_codes FOR ALL
    USING (public.is_admin())
    WITH CHECK (public.is_admin());

-- Seed initial promo codes
INSERT INTO public.promo_codes (code, discount_percent, min_order_amount, is_active) VALUES
    ('GAMEZONE10', 10, 500000, true),
    ('PRO5', 5, 0, true),
    ('WELCOME15', 15, 1500000, true)
ON CONFLICT (code) DO NOTHING;

-- 4. Saved Delivery Addresses
CREATE TABLE IF NOT EXISTS public.delivery_addresses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    label TEXT NOT NULL DEFAULT 'Дом',
    address TEXT NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_delivery_addresses_user ON public.delivery_addresses(user_id);

ALTER TABLE public.delivery_addresses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage their own delivery addresses" ON public.delivery_addresses;
CREATE POLICY "Users manage their own delivery addresses"
    ON public.delivery_addresses FOR ALL
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
