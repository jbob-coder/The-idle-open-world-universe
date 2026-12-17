# GODSEED — Catálogo de 52 lugares: 26 existentes + 26 propuestos

**2026-12-17 AST · Área autorizada: mapa.** Tabla de consulta del propietario. Los primeros 26 corresponden al grafo de diseño existente; los otros 26 son propuestas nuevas solicitadas por el propietario. No es un mapa de conocimiento del jugador, una modificación del juego, una garantía de acceso o una aceptación de coordenadas/registro visual.

Fuentes: [grafo existente](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/data/world/local_route_design.json), [WORLD.md](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/WORLD.md), [LOCAL_LIFE.md](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/LOCAL_LIFE.md), [decisiones del propietario](decisions.md), [candidato de registro visual](https://github.com/jbob-coder/The-idle-open-world-universe/blob/7bd04335e4de5b7853f1280f63d18891df889cdc/mobile/tasks/coastal_image_registration_v2.json), [aprobación de dirección cartográfica](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/tasks/COASTAL_MAP_OWNER_APPROVAL.md).

El diseño inicial usa seis grupos funcionales locales. El candidato visual posterior tiene doce áreas propuestas, no seis; estas categorías locales no establecen límites geométricos ni asignan nuevos pines. Por prudencia, los nuevos lugares no tienen coordenadas, distancias ni tiempos fijados. En viviendas, los hogares que se nombran son asignaciones de referencia de LOCAL_LIFE, no presencia actual ni permiso para entrar. Todas las rutas del grafo existente indican acceso sin resolver. Distancias desde B2 son suma de tramos del grafo de referencia, no medidas del mapa visual ni tiempos de viaje.

## A. Los 26 lugares existentes

| ID | Lugar (ES) | Nombre fuente (EN) | Grupo funcional | Descripción | Conexiones directas y longitud de diseño | Desde B2 |
| --- | --- | --- | --- | --- | --- | --- |
| LOC-0001 | Apartamento B2 | Apartment B2 | Edificio residencial | Vivienda privada con dormitorio, baño, cocina, sala y servicios básicos. Hogar inicial de referencia; condiciones y ocupación dependen del personaje. | LOC-0002 (6 m) | 0 m |
| LOC-0002 | Descanso del piso superior | Upper-floor landing | Edificio residencial | Pasillo compartido que comunica los apartamentos B2 y B1 con la escalera. | LOC-0001 (6 m), LOC-0003 (9 m), LOC-0015 (14 m) | 6 m |
| LOC-0003 | Vestíbulo del edificio | Building lobby | Edificio residencial | Área común de entrada en la planta baja; conecta la escalera con la salida. | LOC-0002 (9 m), LOC-0004 (8 m) | 15 m |
| LOC-0004 | Entrada del edificio | Building entrance | Calle residencial | Umbral exterior que da acceso a la acera y al cruce residencial. | LOC-0003 (8 m), LOC-0005 (100 m) | 23 m |
| LOC-0005 | Cruce residencial | Residential street junction | Calle residencial | Conexión central hacia viviendas, parada, servicios, escuela y recreación. | LOC-0004 (100 m), LOC-0006 (200 m), LOC-0007 (70 m), LOC-0011 (330 m), LOC-0014 (160 m), LOC-0016 (50 m), LOC-0017 (50 m), LOC-0018 (100 m), LOC-0019 (95 m), LOC-0026 (60 m) | 123 m |
| LOC-0006 | Cruce de servicios | Town services junction | Centro local | Calle comercial que enlaza tienda, clínica, taller, viviendas y corredor costero. | LOC-0005 (200 m), LOC-0008 (30 m), LOC-0009 (80 m), LOC-0010 (60 m), LOC-0012 (210 m), LOC-0020 (55 m), LOC-0021 (55 m) | 323 m |
| LOC-0007 | Parada de autobús local | Local bus stop | Calle residencial | Punto de espera para transporte; horarios y destinos no definidos. | LOC-0005 (70 m) | 193 m |
| LOC-0008 | Tienda de comestibles | Grocery store | Centro local | Establecimiento de alimentos y productos domésticos; inventario y precios no fijados aquí. | LOC-0006 (30 m) | 353 m |
| LOC-0009 | Clínica comunitaria | Community clinic | Centro local | Atención ambulatoria básica; personal, acceso y disponibilidad dependen del estado real. | LOC-0006 (80 m) | 403 m |
| LOC-0010 | Taller de reparaciones | Repair workshop | Centro local | Mantenimiento de equipos o vehículos; posibles trabajos sin vacantes garantizadas. | LOC-0006 (60 m) | 383 m |
| LOC-0011 | Escuela local | Local school | Vecindario interior | Centro educativo y ancla de aproximación a dos viviendas interiores. | LOC-0005 (330 m), LOC-0022 (55 m), LOC-0023 (55 m) | 453 m |
| LOC-0012 | Cruce de la carretera costera | Coastal road junction | Corredor costero | Conexión hacia el frente marítimo; no presupone rutas a otros asentamientos. | LOC-0006 (210 m), LOC-0013 (220 m) | 533 m |
| LOC-0013 | Puerto pesquero | Fishing harbor | Frente marítimo | Puerto de trabajo con actividad pesquera y mantenimiento de embarcaciones; sin acceso universal. | LOC-0012 (220 m), LOC-0024 (60 m), LOC-0025 (70 m) | 753 m |
| LOC-0014 | Área recreativa comunitaria | Community recreation area | Vecindario interior | Espacio público al aire libre para caminar y hacer ejercicio ordinario. | LOC-0005 (160 m) | 283 m |
| LOC-0015 | Apartamento B1 | Apartment B1 | Edificio residencial | Vivienda privada en el mismo piso que B2. Hogar de referencia: Mara Ellison. | LOC-0002 (14 m) | 20 m |
| LOC-0016 | Vivienda residencial 01 | Residential dwelling 01 | Calle residencial | Vivienda privada próxima al cruce residencial. Hogar de referencia: Tessa Marin. | LOC-0005 (50 m) | 173 m |
| LOC-0017 | Vivienda residencial 02 | Residential dwelling 02 | Calle residencial | Otra vivienda privada del sector residencial. Hogar de referencia: Eli Mercer. | LOC-0005 (50 m) | 173 m |
| LOC-0018 | Vivienda residencial 03 | Residential dwelling 03 | Calle residencial | Vivienda privada conectada al cruce residencial. Hogar de referencia: Leena Farrow. | LOC-0005 (100 m) | 223 m |
| LOC-0019 | Vivienda residencial 04 | Residential dwelling 04 | Calle residencial | Vivienda privada del vecindario. Hogar de referencia: Adrian Bell. | LOC-0005 (95 m) | 218 m |
| LOC-0020 | Vivienda céntrica 01 | Town dwelling 01 | Centro local | Vivienda privada próxima al cruce comercial. Hogar de referencia: Jonas Reed. | LOC-0006 (55 m) | 378 m |
| LOC-0021 | Vivienda céntrica 02 | Town dwelling 02 | Centro local | Segunda vivienda privada próxima a servicios. Hogar de referencia: Nia Solis. | LOC-0006 (55 m) | 378 m |
| LOC-0022 | Vivienda interior 01 | Inland dwelling 01 | Vecindario interior | Vivienda privada con aproximación por la escuela. Hogar de referencia: Sera Hale. | LOC-0011 (55 m) | 508 m |
| LOC-0023 | Vivienda interior 02 | Inland dwelling 02 | Vecindario interior | Segunda vivienda privada en el vecindario interior. Hogar de referencia: Owen Voss. | LOC-0011 (55 m) | 508 m |
| LOC-0024 | Vivienda marítima 01 | Waterfront dwelling 01 | Frente marítimo | Vivienda privada cercana al puerto. Hogar de referencia: Cal Rivas. | LOC-0013 (60 m) | 813 m |
| LOC-0025 | Vivienda marítima 02 | Waterfront dwelling 02 | Frente marítimo | Segunda vivienda privada cerca del frente marítimo. Hogar de referencia: Iris Dane. | LOC-0013 (70 m) | 823 m |
| LOC-0026 | Vivienda residencial 05 | Residential dwelling 05 | Calle residencial | Vivienda privada conectada al cruce residencial. Hogar de referencia: Noel Vega. | LOC-0005 (60 m) | 183 m |

## B. Los 26 nuevos lugares propuestos

| ID | Lugar (ES) | Nombre propuesto (EN) | Grupo funcional | Descripción / posible función | Conexión propuesta | Tiempo y distancia |
| --- | --- | --- | --- | --- | --- | --- |
| LOC-0027 | Patio comunitario | Shared courtyard | Edificio residencial | Área común exterior del edificio para descanso y conversaciones; posibles encuentros según el estado del mundo. | LOC-0004 ↔ LOC-0027 (RTE-0026) | Pendiente |
| LOC-0028 | Acceso a la azotea | Roof access | Edificio residencial | Punto de acceso a la cubierta del edificio; observación o exploración únicamente si existe permiso y acceso seguro. | LOC-0002 ↔ LOC-0028 (RTE-0027) | Pendiente |
| LOC-0029 | Área de mantenimiento | Building maintenance area | Edificio residencial | Acceso a un espacio de equipos y servicios comunes; no implica ingreso a instalaciones cerradas. | LOC-0003 ↔ LOC-0029 (RTE-0028) | Pendiente |
| LOC-0030 | Cafetería del vecindario | Neighborhood cafe | Calle residencial | Pequeño local para comer, conversar y conocer actividades de la comunidad. | LOC-0005 ↔ LOC-0030 (RTE-0029) | Pendiente |
| LOC-0031 | Centro vecinal | Neighborhood community hall | Calle residencial | Local de reuniones y actividades de la comunidad; posible punto de información y solicitudes. | LOC-0005 ↔ LOC-0031 (RTE-0030) | Pendiente |
| LOC-0032 | Pasaje lateral | Residential side passage | Calle residencial | Paso secundario entre propiedades, útil para variar la exploración; no es un atajo entre rutas ya existentes. | LOC-0005 ↔ LOC-0032 (RTE-0031) | Pendiente |
| LOC-0033 | Ferretería | Hardware shop | Calle residencial | Comercio de herramientas y suministros; no fija existencias, precios ni recompensas. | LOC-0005 ↔ LOC-0033 (RTE-0032) | Pendiente |
| LOC-0034 | Plaza comercial | Town square | Centro local | Espacio abierto de encuentro que organiza nuevos servicios del centro. | LOC-0006 ↔ LOC-0034 (RTE-0033) | Pendiente |
| LOC-0035 | Imprenta | Print shop | Centro local | Local de impresión y fotocopiado; posibilidad de actividad laboral voluntaria, sin asignar empleo. | LOC-0034 ↔ LOC-0035 (RTE-0034) | Pendiente |
| LOC-0036 | Biblioteca pública | Public library | Centro local | Lugar de lectura, consulta e investigación; posibles recursos informativos sin inventario garantizado. | LOC-0034 ↔ LOC-0036 (RTE-0035) | Pendiente |
| LOC-0037 | Farmacia | Pharmacy | Centro local | Comercio de suministros sanitarios; distinto de la clínica y sin stock ni tratamiento garantizado. | LOC-0006 ↔ LOC-0037 (RTE-0036) | Pendiente |
| LOC-0038 | Recepción de comisaría | Police station reception | Centro local | Punto público de atención policial; trámites o denuncias sujetos a condiciones, sin acceso a áreas internas. | LOC-0034 ↔ LOC-0038 (RTE-0037) | Pendiente |
| LOC-0039 | Oficina municipal | Municipal office | Centro local | Punto de atención comunitaria y consulta de avisos locales; no introduce burocracia obligatoria. | LOC-0034 ↔ LOC-0039 (RTE-0038) | Pendiente |
| LOC-0040 | Tienda de segunda mano | Secondhand shop | Centro local | Comercio de objetos usados; oportunidades de adquisición o intercambio sujetas al sistema económico. | LOC-0006 ↔ LOC-0040 (RTE-0039) | Pendiente |
| LOC-0041 | Entrada al sendero interior | Inland trailhead | Vecindario interior | Acceso propuesto a una senda fuera de las calles principales, para exploración progresiva. | LOC-0014 ↔ LOC-0041 (RTE-0040) | Pendiente |
| LOC-0042 | Claro arbolado | Wooded clearing | Vecindario interior | Pequeño espacio abierto al final de la senda; puede servir como lugar tranquilo de exploración. | LOC-0041 ↔ LOC-0042 (RTE-0041) | Pendiente |
| LOC-0043 | Acceso a vía ferroviaria antigua | Old railway approach | Vecindario interior | Punto de aproximación a una vía en desuso; no abre viajes ferroviarios ni garantiza paso a infraestructura cerrada. | LOC-0041 ↔ LOC-0043 (RTE-0042) | Pendiente |
| LOC-0044 | Puente ferroviario abandonado | Abandoned railway bridge | Vecindario interior | Hito de exploración conectado a la antigua vía; no activa poderes, encuentros ni acceso por sí mismo. | LOC-0043 ↔ LOC-0044 (RTE-0043) | Pendiente |
| LOC-0045 | Mirador costero | Coastal lookout | Corredor costero | Punto de observación del litoral desde el corredor costero; sin coordenadas ni vistas precisas asignadas. | LOC-0012 ↔ LOC-0045 (RTE-0044) | Pendiente |
| LOC-0046 | Estación de servicio | Roadside service station | Corredor costero | Local junto a la carretera para suministros de viaje; combustible, uso y acceso aún por definir. | LOC-0012 ↔ LOC-0046 (RTE-0045) | Pendiente |
| LOC-0047 | Acceso a la playa | Beach access | Corredor costero | Ancla de llegada al litoral arenoso; no afirma que sea la playa regional registrada en la imagen. | LOC-0012 ↔ LOC-0047 (RTE-0046) | Pendiente |
| LOC-0048 | Sendero del litoral | Coastal footpath | Corredor costero | Tramo peatonal propuesto conectado al acceso de playa; no crea atajos marítimos ni navegación. | LOC-0047 ↔ LOC-0048 (RTE-0047) | Pendiente |
| LOC-0049 | Muelle peatonal | Pedestrian pier | Frente marítimo | Aproximación a un muelle del frente marítimo; tránsito sujeto al acceso y condiciones reales. | LOC-0013 ↔ LOC-0049 (RTE-0048) | Pendiente |
| LOC-0050 | Mercado pesquero | Fish market | Frente marítimo | Punto de venta e intercambio vinculado al puerto; suministros, horarios y comercio no definidos. | LOC-0013 ↔ LOC-0050 (RTE-0049) | Pendiente |
| LOC-0051 | Exterior de almacén portuario | Harbor warehouse approach | Frente marítimo | Aproximación a un almacén de equipos o mercancías; entrada interior no autorizada implícitamente. | LOC-0013 ↔ LOC-0051 (RTE-0050) | Pendiente |
| LOC-0052 | Acceso al rompeolas | Breakwater approach | Frente marítimo | Punto de aproximación a la estructura costera; no supone permiso, seguridad de paso ni acceso al mar. | LOC-0049 ↔ LOC-0052 (RTE-0051) | Pendiente |

### Distribución de ampliación

| Grupo funcional local | Nuevos lugares |
| --- | ---: |
| Edificio residencial | 3 |
| Calle residencial | 4 |
| Centro local | 7 |
| Vecindario interior | 4 |
| Corredor costero | 4 |
| Frente marítimo | 4 |
| Total | 26 |

## Conexión y límites

La [propuesta estructurada](map/location-expansion-52.review.json) reserva LOC-0027–LOC-0052 y RTE-0026–RTE-0051 únicamente para revisión. Al considerarla junto al grafo existente (sin modificarlo), los 52 puntos forman una red conectada de 51 enlaces sin duplicados. Cada fila nueva tiene una conexión hacia un lugar anterior; el grafo lógico no prueba traversabilidad real ni garantiza rutas activas. Los nombres de instalaciones/funciones nuevas son decisiones de diseño propuestas, no confirmación de ubicación física, economía, NPC, eventos, habilidades o contenido de misión. No introducir un nuevo mundo activo ni alterar imágenes aprobadas.

- Conservar los 26 IDs y 25 rutas originales.
- Registrar nuevos pines y escala solo contra la imagen aprobada, con revisión del área; distinguir legado de la futura migración.
- Fijar los tiempos de viaje por ruta solo en la tarea autorizada correspondiente. El metro no se convierte automáticamente en tiempo; no afirmar que se implementó el objetivo 80/20.
- Acceso, descubrimiento, horarios, disponibilidad y eventos se resuelven por los sistemas existentes; no asignar residentes nuevos ni exponer información privada en la UI.
- [Registro de la tarea](records/20261217-map-26-location-catalog.md).
