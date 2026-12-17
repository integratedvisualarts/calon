-- Preserve original PNG logo bytes; leave campaign and image-processing inputs JPEG-only.
-- Run on the existing pilot database, after migration 004.
begin;
alter table public.calon_workspace_docs drop constraint calon_workspace_docs_image_check;
alter table public.calon_workspace_docs add constraint calon_workspace_docs_image_check check (
 length(image)<=2200000 and (image='' or image like 'data:image/jpeg;base64,%' or (kind='brand' and image like 'data:image/png;base64,%'))
);
commit;
