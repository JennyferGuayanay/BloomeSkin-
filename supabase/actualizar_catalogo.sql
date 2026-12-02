-- Actualiza exclusivamente las fichas y los atributos descriptivos de los 12 productos sembrados.
begin;

do $catalogo$
declare
  v_actualizados integer;
begin
  with datos(id, nombre, marca, categoria, tipos_piel, descripcion, ingredientes, modo_uso, contenido) as (
    values
    ('producto-1', 'Low pH Good Morning Gel Cleanser', 'COSRX', 'limpieza', array['mixta', 'grasa'],
     'Gel limpiador de pH bajo que retira las impurezas de la limpieza diaria.', array['Aceite de árbol de té', 'Betaína salicilato', 'Alantoína'], 'Masajea sobre la piel húmeda y enjuaga con agua tibia.', '150 ml'),
    ('producto-2', 'Heartleaf Pore Control Cleansing Oil', 'Anua', 'limpieza', array['seca', 'normal', 'mixta'],
     'Aceite limpiador que emulsiona con agua y ayuda a retirar maquillaje y protector solar.', array['Houttuynia cordata', 'Aceite de jojoba'], 'Masajea sobre la piel seca, emulsiona con agua y enjuaga.', '200 ml'),
    ('producto-3', 'Heartleaf 77 Soothing Toner', 'Anua', 'hidratacion', array['sensible', 'mixta'],
     'Tónico acuoso con 77 % de heartleaf para una hidratación ligera tras la limpieza.', array['Houttuynia cordata', 'Glicerina', 'Pantenol', 'Ácido hialurónico'], 'Aplica con las yemas de los dedos o un disco de algodón tras la limpieza.', '250 ml'),
    ('producto-4', 'Madagascar Centella Ampoule', 'SKIN1004', 'tratamiento', array['sensible', 'grasa'],
     'Ampolla ligera de centella de Madagascar para hidratar y reconfortar la piel.', array['Extracto de Centella asiatica'], 'Reparte unas gotas sobre el rostro y da toques suaves hasta que se absorban.', '100 ml'),
    ('producto-5', 'Niacinamide 10% + Zinc 1%', 'The Ordinary', 'tratamiento', array['grasa', 'mixta'],
     'Sérum acuoso que ayuda a reducir el aspecto del brillo y a mejorar la apariencia de la textura.', array['Niacinamida al 10 %', 'Zinc PCA al 1 %'], 'Aplica unas gotas sobre el rostro por la mañana y por la noche.', '30 ml'),
    ('producto-6', 'Hyaluronic Acid 2% + B5', 'The Ordinary', 'tratamiento', array['seca', 'normal'],
     'Sérum hidratante con formas de ácido hialurónico de distintos pesos moleculares y ceramidas.', array['Ácido hialurónico', 'Pantenol (provitamina B5)', 'Ceramidas'], 'Aplica unas gotas antes de la crema por la mañana o por la noche.', '30 ml'),
    ('producto-7', 'Ceramic Milk Ampoule', 'TIRTIR', 'hidratacion', array['seca', 'normal'],
     'Ampolla de textura lechosa con emolientes que ayudan a mantener la hidratación.', array['Fermento de leche de soja', 'Escualano', 'Aceite de salvado de arroz', 'Ceramidas'], 'Después del tónico, distribuye unas gotas y aplica tu hidratante.', '40 ml'),
    ('producto-8', 'Glow Serum', 'Beauty of Joseon', 'tratamiento', array['grasa', 'mixta'],
     'Sérum de textura ligera con propóleo y niacinamida para un acabado luminoso.', array['Extracto de propóleo al 60 %', 'Niacinamida al 2 %', 'Betaína salicilato'], 'Aplica unas gotas y da toques suaves para favorecer la absorción.', '30 ml'),
    ('producto-9', 'Advanced Snail 96 Mucin Power Essence', 'COSRX', 'hidratacion', array['normal', 'seca'],
     'Esencia ligera con filtrado de secreción de caracol para hidratar y suavizar la piel.', array['Filtrado de secreción de caracol', 'Hialuronato de sodio', 'Pantenol'], 'Después de limpiar y tonificar, extiende una pequeña cantidad con toques suaves.', '100 ml'),
    ('producto-10', 'Hyalu-Cica Water-Fit Sun Serum', 'SKIN1004', 'proteccion', array['grasa', 'mixta'],
     'Protector solar facial SPF50+ PA++++ de textura ligera, con centella y ácido hialurónico.', array['Filtros UV', 'Extracto de Centella asiatica', 'Ácido hialurónico'], 'Distribuye uniformemente como último paso de la rutina de día y reaplica según el envase.', '50 ml'),
    ('producto-11', 'Relief Sun', 'Beauty of Joseon', 'proteccion', array['seca', 'normal'],
     'Protector solar en crema SPF50+ PA++++ con extracto de arroz y acabado hidratante.', array['Filtros UV', 'Extracto de arroz', 'Niacinamida'], 'Distribuye uniformemente en las zonas expuestas como último paso de la rutina de día.', '50 ml'),
    ('producto-12', 'Milk Skin Toner', 'TIRTIR', 'hidratacion', array['normal', 'seca'],
     'Tónico lechoso hidratante con salvado de arroz, niacinamida y ceramida.', array['Extracto de salvado de arroz', 'Niacinamida al 2 %', 'Pantenol', 'Ceramida NP'], 'Tras la limpieza, aplica un poco de tónico con las palmas y da toques suaves.', '150 ml')
  ), productos_actualizados as (
    update public.productos p
    set nombre = d.nombre, marca = d.marca, categoria = d.categoria, tipos_piel = d.tipos_piel
    from datos d where p.id = d.id
    returning p.id
  )
  insert into public.fichas_producto(producto_id, descripcion, ingredientes, modo_uso, contenido)
    select d.id, d.descripcion, d.ingredientes, d.modo_uso, d.contenido
    from datos d join productos_actualizados p on p.id = d.id
    on conflict (producto_id) do update set
      descripcion = excluded.descripcion, ingredientes = excluded.ingredientes,
      modo_uso = excluded.modo_uso, contenido = excluded.contenido;

  get diagnostics v_actualizados = row_count;
  if v_actualizados <> 12 then
    raise exception 'Se esperaban 12 productos sembrados y se encontraron %', v_actualizados;
  end if;
end $catalogo$;

commit;
