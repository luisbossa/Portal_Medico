/* Datos iniciales: protocolos y sus documentos.
   recursos.tipo: protocolo | pdf | tabla | video
   url '#' = documento aún no cargado. Para un PDF propio: guardarlo en public/docs/
   y poner la ruta, por ejemplo '/docs/hta-protocolo.pdf'. */

module.exports = [
  {
    id: 'hta',
    titulo: 'Hipertensión arterial',
    categoria: 'cronicas',
    claves: 'HTA presión arterial I10 riesgo cardiovascular',
    recursos: [
      { tipo: 'protocolo', texto: 'Guía de atención de hipertensión arterial', url: '#' },
      { tipo: 'tabla', texto: 'Tablas de riesgo cardiovascular OPS', url: '#' }
    ]
  },
  {
    id: 'dm2',
    titulo: 'Diabetes mellitus tipo 2',
    categoria: 'cronicas',
    claves: 'DM2 glicemia HbA1c hemoglobina glicosilada E11 metformina insulina',
    recursos: [
      { tipo: 'protocolo', texto: 'Guía de atención de diabetes tipo 2', url: '#' },
      { tipo: 'tabla', texto: 'Antidiabéticos disponibles en la LOM', url: '#' }
    ]
  },
  {
    id: 'erc',
    titulo: 'Enfermedad renal crónica',
    categoria: 'cronicas',
    claves: 'ERC riñón creatinina filtración glomerular TFG N18 albuminuria',
    recursos: [
      { tipo: 'protocolo', texto: 'Guía de detección y manejo de ERC', url: '#' },
      { tipo: 'tabla', texto: 'Criterios de referencia a nefrología', url: '#' }
    ]
  },
  {
    id: 'obesidad',
    titulo: 'Sobrepeso y obesidad',
    categoria: 'cronicas',
    claves: 'IMC peso E66 nutrición actividad física',
    recursos: [
      { tipo: 'protocolo', texto: 'Guía de manejo del sobrepeso y la obesidad', url: '#' }
    ]
  },
  {
    id: 'dislipidemia',
    titulo: 'Dislipidemias',
    categoria: 'cronicas',
    claves: 'colesterol triglicéridos LDL estatinas E78',
    recursos: [
      { tipo: 'protocolo', texto: 'Guía de manejo de dislipidemias', url: '#' },
      { tipo: 'tabla', texto: 'Metas de LDL según riesgo', url: '#' }
    ]
  },
  {
    id: 'prenatal',
    titulo: 'Control prenatal',
    categoria: 'materno',
    claves: 'embarazo gestante FUM FPP edad gestacional obstetricia',
    recursos: [
      { tipo: 'protocolo', texto: 'Guía de atención integral del embarazo', url: '#' }
    ]
  },
  {
    id: 'crecimiento',
    titulo: 'Crecimiento y desarrollo infantil',
    categoria: 'materno',
    claves: 'niño niña pediatría talla peso perímetro cefálico OMS',
    recursos: [
      { tipo: 'protocolo', texto: 'Guía de vigilancia del crecimiento y desarrollo', url: '#' },
      { tipo: 'tabla', texto: 'Gráficas de crecimiento OMS', url: '#' },
      { tipo: 'tabla', texto: 'Hitos del desarrollo por edad', url: '#' }
    ]
  },
  {
    id: 'vacunacion',
    titulo: 'Esquema nacional de vacunación',
    categoria: 'materno',
    claves: 'vacunas inmunización influenza esquema',
    recursos: [
      { tipo: 'tabla', texto: 'Esquema oficial de vacunación', url: '#' },
      { tipo: 'protocolo', texto: 'Lineamientos de vacunación', url: '#' }
    ]
  },
  // Tarjeta general: «Lineamientos» y «Papelería» despliegan sus documentos.
  // Solo se listan las enfermedades que tienen lineamiento propio.
  {
    id: 'edo',
    titulo: 'Enfermedades de declaración obligatoria',
    categoria: 'infecciosas',
    claves: 'EDO vigilancia epidemiológica notificación obligatoria lineamientos fichas de investigación boleta INCIENSA R-85 VE-01',
    recursos: [
      { tipo: 'lineamiento', texto: 'Dengue, chikungunya y zika', url: '#' },
      { tipo: 'lineamiento', texto: 'Sarampión y rubéola', url: '#' },
      { tipo: 'lineamiento', texto: 'Tos ferina', url: '#' },
      { tipo: 'lineamiento', texto: 'Tuberculosis', url: '#' },
      { tipo: 'lineamiento', texto: 'Malaria', url: '#' },
      { tipo: 'lineamiento', texto: 'Leptospirosis', url: '#' },
      { tipo: 'lineamiento', texto: 'Influenza y otros virus respiratorios', url: '#' },
      { tipo: 'papeleria', texto: 'Fichas de investigación epidemiológica', url: '#' },
      { tipo: 'papeleria', texto: 'Boleta R-85 de INCIENSA', url: '#' }
    ]
  },
  {
    id: 'dengue',
    titulo: 'Dengue',
    categoria: 'infecciosas',
    claves: 'arbovirus fiebre A90 A91 signos de alarma hidratación',
    recursos: [
      { tipo: 'protocolo', texto: 'Guía de atención de dengue', url: '#' },
      { tipo: 'tabla', texto: 'Hoja de seguimiento del paciente', url: '#' }
    ]
  },
  {
    id: 'ira',
    titulo: 'Infecciones respiratorias agudas',
    categoria: 'infecciosas',
    claves: 'IRA neumonía bronquiolitis influenza COVID tos J06',
    recursos: [
      { tipo: 'protocolo', texto: 'Guía de manejo de IRA', url: '#' }
    ]
  },
  {
    id: 'mama',
    titulo: 'Detección temprana de cáncer de mama',
    categoria: 'oncologia',
    claves: 'mamografía BI-RADS tamizaje C50',
    recursos: [
      { tipo: 'protocolo', texto: 'Guía de detección de cáncer de mama', url: '#' },
      { tipo: 'tabla', texto: 'Clasificación BI-RADS', url: '#' },
      { tipo: 'video', texto: 'Video: autoexploración mamaria', url: '#' }
    ]
  },
  {
    id: 'cervix',
    titulo: 'Tamizaje de cáncer de cérvix',
    categoria: 'oncologia',
    claves: 'papanicolaou citología VPH C53',
    recursos: [
      { tipo: 'protocolo', texto: 'Guía de tamizaje de cáncer de cérvix', url: '#' },
      { tipo: 'tabla', texto: 'Conducta según resultado de citología', url: '#' }
    ]
  },
  {
    id: 'cancer-infantil',
    titulo: 'Signos de alerta de cáncer infantil',
    categoria: 'oncologia',
    claves: 'leucemia retinoblastoma pupila blanca niños',
    recursos: [
      { tipo: 'tabla', texto: 'Ruta de referencia urgente', url: '#' }
    ]
  },
  {
    id: 'depresion',
    titulo: 'Depresión y ansiedad',
    categoria: 'mental',
    claves: 'PHQ-9 GAD-7 F32 F41 antidepresivos',
    recursos: [
      { tipo: 'protocolo', texto: 'Guía de manejo en primer nivel', url: '#' },
      { tipo: 'tabla', texto: 'Cuestionarios PHQ-9 y GAD-7', url: '#' }
    ]
  },
  {
    id: 'suicidio',
    titulo: 'Riesgo suicida',
    categoria: 'mental',
    claves: 'ideación suicida intento autolesión urgencia',
    recursos: [
      { tipo: 'protocolo', texto: 'Protocolo de atención del riesgo suicida', url: '#' }
    ]
  }
];
