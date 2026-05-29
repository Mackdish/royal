CREATE TABLE public.service_products (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  service_id UUID NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity_per_service NUMERIC NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (service_id, product_id)
);

GRANT SELECT ON public.service_products TO authenticated;
GRANT ALL ON public.service_products TO service_role;

ALTER TABLE public.service_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Auth read service_products" ON public.service_products FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin manage service_products" ON public.service_products FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));