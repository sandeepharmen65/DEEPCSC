-- This unused legacy bucket was public. Keep any remaining assets private.
update storage.buckets
set public = false
where id = 'JPG'
  and public = true;
