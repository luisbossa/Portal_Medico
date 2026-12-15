/* Documentos de la tarjeta «Enfermedades de declaración obligatoria».
   Origen: carpeta «Lineamientos y Protocolos Epidemiología» (solo los PDF).
   Los archivos están en public/docs/epidemiologia/<carpeta>/<archivo>.pdf

   texto: «Enfermedad · Documento». En el portal la lista se ordena
   alfabéticamente y se agrupa por la parte antes de « · ». */

const D = '/docs/epidemiologia';

const lineamientos = [
  ['Abuso sexual · Protocolo de las 72 horas', `${D}/abuso-sexual/protocolo-72-horas.pdf`],
  ['APER · Exacerbación del asma y EPOC', `${D}/aper/exacerbacion-asma-epoc.pdf`],
  ['APER · Lineamientos de las Clínicas AIRE', `${D}/aper/lineamientos-clinicas-aire.pdf`],
  ['Bioterrorismo · Protocolo de bioterrorismo', `${D}/bioterrorismo/protocolo-bioterrorismo.pdf`],
  ['Brotes · Oficio DRSS-DRIPSSCN-1293-2025 (DRIPSSCN-UVE-0017-2025)', `${D}/brotes/oficio-drss-dripsscn-1293-2025.pdf`],
  ['Brotes · Instrucción de trabajo: monitoreo del informe de campo', `${D}/brotes/instruccion-informe-de-campo.pdf`],
  ['Brotes · MOPECE: investigación de brotes', `${D}/brotes/mopece-brotes.pdf`],
  ['Brucelosis · Lineamiento de vigilancia de la brucelosis humana', `${D}/brucelosis/lineamiento-vigilancia-brucelosis.pdf`],
  ['Brucelosis · Protocolo de brucelosis', `${D}/brucelosis/protocolo-brucelosis.pdf`],
  ['Chagas · Norma de atención integral de la enfermedad de Chagas (37269)', `${D}/chagas/norma-atencion-chagas.pdf`],
  ['Chikungunya · Protocolo de vigilancia de chikungunya', `${D}/chikungunya/protocolo-vigilancia-chikungunya.pdf`],
  ['Cólera · Protocolo de vigilancia, atención y control del cólera (2023)', `${D}/colera/protocolo-colera-2023.pdf`],
  ['COVID-19 · Lineamiento COVID-19 (15 de agosto)', `${D}/covid/covid-15-agosto.pdf`],
  ['Dengue · Protocolo nacional para la vigilancia del dengue (febrero 2026)', `${D}/dengue/protocolo-vigilancia-dengue-2026.pdf`],
  ['Dengue · Protocolo de atención y manejo de pacientes con dengue (2024)', `${D}/dengue/protocolo-atencion-dengue-2024.pdf`],
  ['Encefalitis · Alerta por virus del Nilo Occidental', `${D}/encefalitis/alerta-virus-nilo-occidental.pdf`],
  ['Encefalitis · Protocolo de vigilancia de encefalitis (marzo 2016)', `${D}/encefalitis/protocolo-encefalitis-2016.pdf`],
  ['EVALI · Protocolo nacional de vigilancia del síndrome pulmonar asociado al vapeo', `${D}/evali/protocolo-evali.pdf`],
  ['Fiebre amarilla · Lineamiento de fiebre amarilla', `${D}/fiebre-amarilla/lineamiento-fiebre-amarilla.pdf`],
  ['Fiebre amarilla · Protocolo de vigilancia y control de fiebre amarilla', `${D}/fiebre-amarilla/protocolo-fiebre-amarilla.pdf`],
  ['Gusano barrenador · Adenda al lineamiento para estandarizar', `${D}/gusano-barrenador/adenda-lineamiento.pdf`],
  ['Gusano barrenador · Lineamiento de gusano barrenador', `${D}/gusano-barrenador/lineamiento-gusano-barrenador.pdf`],
  ['Gusano barrenador · Lineamiento práctico', `${D}/gusano-barrenador/lineamiento-practico.pdf`],
  ['Hansen · Carta MS-DGS-1335-2026: caso infantil y seguimiento de la normativa', `${D}/hansen/carta-ms-dgs-1335-2026.pdf`],
  ['Hansen · Norma de la enfermedad de Hansen (2014)', `${D}/hansen/norma-hansen-2014.pdf`],
  ['Hepatitis · Lineamiento de hepatitis de causa desconocida', `${D}/hepatitis/lineamiento-hepatitis-causa-desconocida.pdf`],
  ['Influenza · Protocolo nacional de vigilancia de influenza y otras virosis respiratorias (2018)', `${D}/influenza/protocolo-influenza-2018.pdf`],
  ['Influenza aviar · Lineamiento de vigilancia de influenza aviar de alta patogenicidad en humanos', `${D}/influenza-aviar/lineamiento-influenza-aviar.pdf`],
  ['Leishmaniasis · Protocolo de leishmaniasis en Costa Rica (2022)', `${D}/leishmaniasis/protocolo-leishmaniasis-2022.pdf`],
  ['Leptospirosis · Protocolo para prevención y control', `${D}/leptospirosis/protocolo-leptospirosis.pdf`],
  ['Listeriosis · Lineamiento de listeriosis', `${D}/listeriosis/lineamiento-listeriosis.pdf`],
  ['Malaria · Protocolo nacional de malaria', `${D}/malaria/protocolo-malaria.pdf`],
  ['Meningitis · Protocolo nacional de vigilancia y control de meningitis bacterianas', `${D}/meningitis/protocolo-meningitis-bacterianas.pdf`],
  ['Notificación obligatoria · Alcance 206 (23/08/2017): enfermedades de notificación obligatoria', `${D}/notificacion-obligatoria/alcance-206-2017-eno.pdf`],
  ['Parotiditis · Protocolo para la vigilancia de parotiditis', `${D}/parotiditis/protocolo-parotiditis.pdf`],
  ['Poliomielitis · Protocolo de vigilancia epidemiológica de la poliomielitis (2025)', `${D}/polio/protocolo-poliomielitis-2025.pdf`],
  ['Rabia · Lineamiento de rabia', `${D}/rabia/lineamiento-rabia.pdf`],
  ['RAM · Oficio GM-10125-2026', `${D}/ram/oficio-gm-10125-2026.pdf`],
  ['RAM · Oficio GM-DDSS-1784-2026 (ASC-0603-2026)', `${D}/ram/oficio-gm-ddss-1784-2026.pdf`],
  ['RAM · Oficio DRSS-GR-0650-2026: traslado del oficio GM-DDSS-1784-2026', `${D}/ram/oficio-drss-gr-0650-2026.pdf`],
  ['RAM · Protocolo de vigilancia epidemiológica de RAM (versión aval)', `${D}/ram/protocolo-ram-version-aval.pdf`],
  ['RAM · Protocolo de vigilancia epidemiológica de RAM (versión 1)', `${D}/ram/protocolo-ram-version-1.pdf`],
  ['Red de vigilancia epidemiológica · Lineamiento operativo para la organización funcional (anexo 0532-2022)', `${D}/epidemiologia/lineamiento-red-vigilancia-0532-2022.pdf`],
  ['Sarampión y rubéola · Manual de respuesta rápida ante un caso sospechoso o confirmado de sarampión', `${D}/sarampion/manual-respuesta-rapida-sarampion.pdf`],
  ['Sarampión y rubéola · Protocolo de sarampión y rubéola (2025)', `${D}/sarampion/protocolo-sarampion-rubeola-2025.pdf`],
  ['Tétanos · Protocolo de vigilancia de tétanos y tétanos neonatal', `${D}/tetanos/protocolo-tetanos.pdf`],
  ['Tétanos · Tétanos neonatal: lineamientos de vacunación', `${D}/tetanos/tetanos-neonatal-vacunacion.pdf`],
  ['Tos ferina · Adenda al protocolo de vigilancia', `${D}/tosferina/adenda-protocolo-tosferina.pdf`],
  ['Tos ferina · Instrucción de trabajo: monitoreo del informe de campo', `${D}/brotes/instruccion-informe-de-campo.pdf`],
  ['Tos ferina · Protocolo de vigilancia de tos ferina (diciembre 2024)', `${D}/tosferina/protocolo-tosferina-2024.pdf`],
  ['Tuberculosis · Norma nacional de tuberculosis (actualizada)', `${D}/tb/norma-nacional-tb.pdf`],
  ['VETAS · Protocolo de VETAS (actualizado 26/01/2024)', `${D}/vetas/protocolo-vetas-2024.pdf`],
  ['VIH e ITS · Directriz 037-S: aseguramiento y atención (2015)', `${D}/vih-its/directriz-037-s-2015.pdf`],
  ['VIH e ITS · Oficio GF-DCE-0179-2024 / GM-2428-2024', `${D}/vih-its/oficio-gf-dce-0179-2024.pdf`],
  ['VIH e ITS · Protocolo nacional de VIH e ITS (2022)', `${D}/vih-its/protocolo-vih-its-2022.pdf`],
  ['Viruela símica · Lineamientos de uso de pruebas PCR para detección (2022)', `${D}/viruela-simica/lineamientos-pcr-viruela-simica.pdf`],
  ['Viruela símica · Protocolo de vigilancia (versión 2)', `${D}/viruela-simica/protocolo-viruela-simica-v2.pdf`],
  ['Zika · Lineamientos nacionales de atención de embarazadas con zika', `${D}/zika/lineamientos-embarazadas-zika.pdf`]
];

// Papelería: fichas de investigación epidemiológica (FIE) y boletas de INCIENSA.
// Origen: carpetas «Fichas Investigaciones» y TOSFERINA, y la boleta R-85 en blanco. Los Word y Excel se descargan
// para llenarlos; los PDF se pueden ver en el portal.
const F = `${D}/fichas`;
const B = `${D}/boletas`;
const papeleria = [
  ['Fichas de investigación · Dengue', `${F}/fie-dengue.pdf`],
  ['Fichas de investigación · Enfermedades raras', `${F}/fie-enfermedades-raras.docx`],
  ['Fichas de investigación · Hepatitis', `${F}/fie-hepatitis.pdf`],
  ['Fichas de investigación · Intoxicación por metanol', `${F}/fie-intoxicacion-metanol.docx`],
  ['Fichas de investigación · Leptospirosis', `${F}/fie-leptospirosis.pdf`],
  ['Fichas de investigación · Sarampión, rubéola y varicela', `${F}/fie-sarampion-rubeola-varicela.docx`],
  ['Fichas de investigación · Sarampión, rubéola y varicela (vigilancia de inmunoprevenibles)', `${F}/fie-sarampion-rubeola-varicela-inmunoprevenibles.pdf`],
  ['Fichas de investigación · Síndrome neuromeníngeo, neumonía, IRAG, tos ferina y EDA grave', `${F}/fie-neuromeningeo-neumonia-irag-tosferina-eda.pdf`],
  ['Fichas de investigación · Tos ferina', `${D}/tosferina/ficha-investigacion-tosferina.pdf`],
  ['Fichas de investigación · Tos ferina', `${F}/fie-tosferina.xlsx`],
  ['Fichas de investigación · Viruela símica (versión 4)', `${F}/fie-viruela-simica-v4.pdf`],
  ['Boletas INCIENSA · R-157: notificación obligatoria de enfermedades raras', `${B}/inciensa-r157-enfermedades-raras.docx`],
  ['Boletas INCIENSA · R-85 (en blanco)', `${B}/inciensa-r85.pdf`]
];

module.exports = [
  ...lineamientos.map(([texto, url]) => ({ tipo: 'lineamiento', texto, url })),
  ...papeleria.map(([texto, url]) => ({ tipo: 'papeleria', texto, url }))
];
