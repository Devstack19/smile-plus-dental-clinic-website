-- Portraits, certificates and tour rooms are shown in their own places on the website.
alter table gallery_items drop constraint gallery_items_kind_check;
alter table gallery_items add constraint gallery_items_kind_check check (kind in ('original','illustration','portrait','certificate','tour'));
