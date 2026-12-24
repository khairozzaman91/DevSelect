
-- Add image storage path if it does not exist
ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS image_path text;

-- Allow logged-in admins to verify their admin status
GRANT EXECUTE ON FUNCTION public.is_devselect_admin()
TO authenticated;


-- Public can view product images
DROP POLICY IF EXISTS "Public can view product images"
ON storage.objects;

CREATE POLICY "Public can view product images"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'product-images');


-- Only admins can upload images
DROP POLICY IF EXISTS "Admins upload product images"
ON storage.objects;

CREATE POLICY "Admins upload product images"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND public.is_devselect_admin()
);


-- Only admins can update images
DROP POLICY IF EXISTS "Admins update product images"
ON storage.objects;

CREATE POLICY "Admins update product images"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND public.is_devselect_admin()
)
WITH CHECK (
  bucket_id = 'product-images'
  AND public.is_devselect_admin()
);


-- Only admins can delete images
DROP POLICY IF EXISTS "Admins delete product images"
ON storage.objects;

CREATE POLICY "Admins delete product images"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND public.is_devselect_admin()
);
