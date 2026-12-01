-- Ejecuta en SQL Editor despu?s de crear y promover al vendedor. Cambia el correo de esta l?nea.
begin;
do $semilla$
declare v_vendedor uuid; v_correo text := 'cambiar-vendedor@example.invalid';
begin
  select u.id into strict v_vendedor from auth.users u join public.perfiles p on p.usuario_id=u.id
  where lower(u.email)=lower(v_correo) and p.rol='vendedor';
  insert into public.productos(id,vendedor_id,nombre,marca,categoria,precio_centavos,tipos_piel,activo) values
    ('producto-1',v_vendedor,'Limpiador suave de té verde','Bruma de Seúl','limpieza',1600,array['mixta','grasa'],true),
    ('producto-2',v_vendedor,'Bálsamo limpiador de arroz','Bruma de Seúl','limpieza',1900,array['seca','normal'],true),
    ('producto-3',v_vendedor,'Gel limpiador calmante','Ritual de Kioto','limpieza',1500,array['sensible','mixta'],true),
    ('producto-4',v_vendedor,'Esencia de centella','Bruma de Seúl','tratamiento',2200,array['sensible','grasa'],true),
    ('producto-5',v_vendedor,'Sérum de niacinamida','Jardín de París','tratamiento',2400,array['grasa','mixta'],true),
    ('producto-6',v_vendedor,'Sérum de ácido hialurónico','Jardín de París','tratamiento',2500,array['seca','normal'],true),
    ('producto-7',v_vendedor,'Crema de ceramidas','Ritual de Kioto','hidratacion',2700,array['seca','sensible'],true),
    ('producto-8',v_vendedor,'Gel hidratante de bambú','Ritual de Kioto','hidratacion',2100,array['grasa','mixta'],true),
    ('producto-9',v_vendedor,'Loción de avena','Alba de Montreal','hidratacion',2000,array['normal','sensible'],true),
    ('producto-10',v_vendedor,'Protector solar ligero','Bruma de Seúl','proteccion',2600,array['grasa','mixta'],true),
    ('producto-11',v_vendedor,'Protector solar mineral','Alba de Montreal','proteccion',2900,array['seca','sensible'],true),
    ('producto-12',v_vendedor,'Protector solar hidratante','Jardín de París','proteccion',2800,array['normal','seca'],true)
  on conflict(id) do nothing;
  insert into public.fichas_producto(producto_id,descripcion,ingredientes,modo_uso,contenido)
  select datos.* from (values
    ('producto-1','Gel espumoso de pH suave que retira el exceso de sebo sin dejar tirantez. El té verde aporta una sensación fresca para empezar el día.',array['Extracto de té verde','Glicerina','Pantenol','Ácido cítrico'],'Masajea sobre el rostro húmedo durante 30 segundos y enjuaga con agua tibia.','150 ml'),
    ('producto-2','Bálsamo que se funde en aceite y luego en leche para disolver protector solar y maquillaje. Deja la piel suave y nutrida.',array['Agua de arroz','Aceite de jojoba','Manteca de karité','Vitamina E'],'Aplica sobre la piel seca, masajea y emulsiona con un poco de agua antes de enjuagar.','100 ml'),
    ('producto-3','Limpiador en gel sin fragancia para pieles reactivas. Calma visualmente el enrojecimiento y respeta la barrera cutánea.',array['Centella asiática','Alantoína','Betaína','Pantenol'],'Úsalo mañana y noche con movimientos suaves. Seca con toques ligeros.','200 ml'),
    ('producto-4','Esencia ligera de absorción rápida que acompaña la reparación de la piel después de la limpieza.',array['Extracto de centella asiática','Madecasósido','Ácido hialurónico','Niacinamida'],'Presiona unas gotas con las palmas después del tónico.','100 ml'),
    ('producto-5','Sérum de textura acuosa que ayuda a unificar el tono y a mantener los poros con apariencia más fina.',array['Niacinamida al 5 %','Zinc PCA','Pantenol','Agua de bambú'],'Aplica dos o tres gotas por la noche antes de la crema hidratante.','30 ml'),
    ('producto-6','Sérum con varios pesos moleculares de ácido hialurónico para una hidratación por capas y un acabado jugoso.',array['Ácido hialurónico','Hialuronato de sodio','Glicerina','Trehalosa'],'Aplica sobre la piel aún húmeda y sella con crema.','30 ml'),
    ('producto-7','Crema rica que refuerza la barrera cutánea durante la noche. Textura untuosa que no se siente pesada.',array['Ceramidas NP, AP y EOP','Escualano','Colesterol','Manteca de karité'],'Usa una capa generosa como último paso de tu rutina nocturna.','50 ml'),
    ('producto-8','Gel hidratante fresco y ligero que se absorbe al instante. Ideal para climas cálidos y pieles con brillo.',array['Extracto de bambú','Ácido hialurónico','Aloe vera','Pantenol'],'Aplica una capa fina por la mañana y por la noche.','80 ml'),
    ('producto-9','Loción ligera de avena coloidal que reconforta la piel tirante y aporta suavidad durante todo el día.',array['Avena coloidal','Glicerina','Alantoína','Aceite de girasol'],'Extiende sobre rostro y cuello después del sérum.','120 ml'),
    ('producto-10','Protector solar fluido de acabado invisible. Se siente como una hidratante ligera y no deja residuo blanco.',array['Filtros UVA y UVB','Niacinamida','Extracto de té verde','Ácido hialurónico'],'Aplica como último paso de la mañana y renueva cada dos horas al sol.','50 ml'),
    ('producto-11','Protector mineral con óxido de zinc pensado para pieles sensibles. Textura cremosa y acabado satinado.',array['Óxido de zinc','Escualano','Centella asiática','Vitamina E'],'Extiende en capas finas al final de la rutina de día.','50 ml'),
    ('producto-12','Protector solar en crema con acabado luminoso que hidrata mientras protege. Gran base para el maquillaje.',array['Filtros UVA y UVB','Ceramidas','Glicerina','Extracto de rosa'],'Aplica dos dedos de producto en rostro y cuello cada mañana.','50 ml')
  ) as datos(id,descripcion,ingredientes,modo_uso,contenido)
  join public.productos p on p.id=datos.id and p.vendedor_id=v_vendedor
  on conflict(producto_id) do nothing;
end $semilla$;
commit;
