/** Fixed CNPq levels 1–3; specialties (level 4) intentionally omitted.
 * Source: https://estatico.cnpq.br/bi/CNPQ/DadosAbertos/Tabelas/AreaConhecimento/area_conhecimento.csv
 * Retrieved 2026-12-16. Used for the FETEC/MS Área - Subárea field, not fair eligibility. */
export const RESEARCH_AREAS = [
  {
    "code": "EXA",
    "label": "Ciências Exatas e da Terra",
    "areas": [
      {
        "label": "Matemática",
        "subareas": [
          "Álgebra",
          "Análise",
          "Geometria e Topologia",
          "Matemática Aplicada"
        ]
      },
      {
        "label": "Probabilidade e Estatística",
        "subareas": [
          "Probabilidade",
          "Estatística",
          "Probabilidade e Estatística Aplicadas"
        ]
      },
      {
        "label": "Ciência da Computação",
        "subareas": [
          "Teoria da Computação",
          "Matemática da Computação",
          "Metodologia e Técnicas da Computação",
          "Sistemas de Computação"
        ]
      },
      {
        "label": "Astronomia",
        "subareas": [
          "Astronomia de Posição e Mecânica Celeste",
          "Astrofísica Estelar",
          "Astrofísica do Meio Interestelar",
          "Astrofísica Extragalactica",
          "Astrofísica do Sistema Solar",
          "Instrumentação Astronômica"
        ]
      },
      {
        "label": "Física",
        "subareas": [
          "Física Geral",
          "Áreas Clássicas de Fenomenologia e suas Aplicações",
          "Física das Partículas Elementares e Campos",
          "Física Nuclear",
          "Física Atômica e Molecular",
          "Física dos Fluídos, Física de Plasmas e Descargas Elétricas",
          "Física da Matéria Condensada"
        ]
      },
      {
        "label": "Química",
        "subareas": [
          "Química Orgânica",
          "Química Inorgânica",
          "Físico-Química",
          "Química Analítica"
        ]
      },
      {
        "label": "Geociências",
        "subareas": [
          "Geologia",
          "Geofísica",
          "Meteorologia",
          "Geodésia",
          "Geografia Física"
        ]
      },
      {
        "label": "Oceanografia",
        "subareas": [
          "Oceanografia Biológica",
          "Oceanografia Física",
          "Oceanografia Química",
          "Oceanografia Geológica"
        ]
      }
    ]
  },
  {
    "code": "BIO",
    "label": "Ciências Biológicas",
    "areas": [
      {
        "label": "Biologia Geral",
        "subareas": []
      },
      {
        "label": "Genética",
        "subareas": [
          "Genética Quantitativa",
          "Genética Molecular e de Microorganismos",
          "Genética Vegetal",
          "Genética Animal",
          "Genética Humana e Médica",
          "Mutagenese"
        ]
      },
      {
        "label": "Botânica",
        "subareas": [
          "Paleobotânica",
          "Morfologia Vegetal",
          "Fisiologia Vegetal",
          "Taxonomia Vegetal",
          "Fitogeografia",
          "Botânica Aplicada"
        ]
      },
      {
        "label": "Zoologia",
        "subareas": [
          "Paleozoologia",
          "Morfologia dos Grupos Recentes",
          "Fisiologia dos Grupos Recentes",
          "Comportamento Animal",
          "Taxonomia dos Grupos Recentes",
          "Zoologia Aplicada"
        ]
      },
      {
        "label": "Ecologia",
        "subareas": [
          "Ecologia Teórica",
          "Ecologia de Ecossistemas",
          "Ecologia Aplicada"
        ]
      },
      {
        "label": "Morfologia",
        "subareas": [
          "Citologia e Biologia Celular",
          "Embriologia",
          "Histologia",
          "Anatomia"
        ]
      },
      {
        "label": "Fisiologia",
        "subareas": [
          "Fisiologia Geral",
          "Fisiologia de Órgãos e Sistemas",
          "Fisiologia do Esforço",
          "Fisiologia Comparada"
        ]
      },
      {
        "label": "Bioquímica",
        "subareas": [
          "Química de Macromoléculas",
          "Bioquímica dos Microorganismos",
          "Metabolismo e Bioenergética",
          "Biologia Molecular",
          "Enzimologia"
        ]
      },
      {
        "label": "Biofísica",
        "subareas": [
          "Biofísica Molecular",
          "Biofísica Celular",
          "Biofísica de Processos e Sistemas",
          "Radiologia e Fotobiologia"
        ]
      },
      {
        "label": "Farmacologia",
        "subareas": [
          "Farmacologia Geral",
          "Farmacologia Autonômica",
          "Neuropsicofarmacologia",
          "Farmacologia Cardiorenal",
          "Farmacologia Bioquímica e Molecular",
          "Etnofarmacologia",
          "Toxicologia",
          "Farmacologia Clínica"
        ]
      },
      {
        "label": "Imunologia",
        "subareas": [
          "Imunoquímica",
          "Imunologia Celular",
          "Imunogenética",
          "Imunologia Aplicada"
        ]
      },
      {
        "label": "Microbiologia",
        "subareas": [
          "Biologia e Fisiologia dos Microorganismos",
          "Microbiologia Aplicada"
        ]
      },
      {
        "label": "Parasitologia",
        "subareas": [
          "Protozoologia de Parasitos",
          "Helmintologia de Parasitos",
          "Entomologia e Malacologia de Parasitos e Vetores"
        ]
      },
      {
        "label": "Biotecnologia",
        "subareas": [
          "Biotecnologia em Saúde Humana e Animal",
          "Biotecnologia Industrial",
          "Biotecnologia Vegetal",
          "Biotecnologia Ambiental e Recursos Naturais"
        ]
      }
    ]
  },
  {
    "code": "ENG",
    "label": "Engenharias",
    "areas": [
      {
        "label": "Engenharia Civil",
        "subareas": [
          "Construção Civil",
          "Estruturas",
          "Geotécnica",
          "Engenharia Hidráulica",
          "Infra-Estrutura de Transportes"
        ]
      },
      {
        "label": "Engenharia de Minas",
        "subareas": [
          "Pesquisa Mineral",
          "Lavra",
          "Tratamento de Minérios"
        ]
      },
      {
        "label": "Engenharia de Materiais e Metalúrgica",
        "subareas": [
          "Instalações e Equipamentos Metalúrgicos",
          "Metalurgia Extrativa",
          "Metalurgia de Transformação",
          "Metalurgia Física",
          "Materiais Não-Metálicos"
        ]
      },
      {
        "label": "Engenharia Elétrica",
        "subareas": [
          "Materiais Elétricos",
          "Medidas Elétricas, Magnéticas e Eletrônicas; Instrumentação",
          "Circuitos Elétricos, Magnéticos e Eletrônicos",
          "Sistemas Elétricos de Potência",
          "Eletrônica Industrial, Sistemas e Controles Eletrônicos",
          "Telecomunicações"
        ]
      },
      {
        "label": "Engenharia Mecânica",
        "subareas": [
          "Fenômenos de Transporte",
          "Engenharia Térmica",
          "Mecânica dos Sólidos",
          "Projetos de Máquinas",
          "Processos de Fabricação"
        ]
      },
      {
        "label": "Engenharia Química",
        "subareas": [
          "Processos Industriais de Engenharia Química",
          "Operações Industriais e Equipamentos para Engenharia Química",
          "Tecnologia Química"
        ]
      },
      {
        "label": "Engenharia Sanitária",
        "subareas": [
          "Recursos Hídricos",
          "Tratamento de Águas de Abastecimento e Residuárias",
          "Saneamento Básico",
          "Saneamento Ambiental"
        ]
      },
      {
        "label": "Engenharia de Produção",
        "subareas": [
          "Gerência de Produção",
          "Pesquisa Operacional",
          "Engenharia do Produto",
          "Engenharia Econômica"
        ]
      },
      {
        "label": "Engenharia Nuclear",
        "subareas": [
          "Aplicações de Radioisótopos",
          "Fusão Controlada",
          "Combustível Nuclear",
          "Tecnologia dos Reatores"
        ]
      },
      {
        "label": "Engenharia de Transportes",
        "subareas": [
          "Planejamento de Transportes",
          "Veículos e Equipamentos de Controle",
          "Operações de Transportes"
        ]
      },
      {
        "label": "Engenharia Naval e Oceânica",
        "subareas": [
          "Hidrodinâmica de Navios e Sistemas Oceânicos",
          "Estruturas Navais e Oceânicas",
          "Máquinas Marítimas",
          "Projeto de Navios e de Sistemas Oceânicos",
          "Tecnologia de Construção Naval e de Sistemas Oceânicos"
        ]
      },
      {
        "label": "Engenharia Aeroespacial",
        "subareas": [
          "Aerodinâmica",
          "Dinâmica de Vôo",
          "Estruturas Aeroespaciais",
          "Materiais e Processos para Engenharia Aeronáutica e Aeroespacial",
          "Propulsão Aeroespacial",
          "Sistemas Aeroespaciais"
        ]
      },
      {
        "label": "Engenharia Biomédica",
        "subareas": [
          "Bioengenharia",
          "Engenharia Médica"
        ]
      },
      {
        "label": "Engenharia de Energia",
        "subareas": [
          "Planejamento Energético",
          "Fontes Renováveis de Energia"
        ]
      }
    ]
  },
  {
    "code": "SAU",
    "label": "Ciências da Saúde",
    "areas": [
      {
        "label": "Medicina",
        "subareas": [
          "Clínica Médica",
          "Cirurgia",
          "Saúde Materno-Infantil",
          "Psiquiatria",
          "Anatomia Patológica e Patologia Clínica",
          "Radiologia Médica",
          "Medicina Legal e Deontologia"
        ]
      },
      {
        "label": "Odontologia",
        "subareas": [
          "Clínica Odontológica",
          "Cirurgia Buco-Maxilo-Facial",
          "Ortodontia",
          "Odontopediatria",
          "Periodontia",
          "Endodontia",
          "Radiologia Odontológica",
          "Odontologia Social e Preventiva",
          "Materiais Odontológicos"
        ]
      },
      {
        "label": "Farmácia",
        "subareas": [
          "Farmacotécnica e tecnologia farmacêutica",
          "Farmacognosia",
          "Avaliação e analises toxicológicas",
          "Garantia e controle de qualidade farmacêuticos",
          "Fisiopatologia e diagnóstico laboratorial",
          "Farmácia clínica, assistência e atenção farmacêuticas",
          "Química Farmacêutica Medicinal"
        ]
      },
      {
        "label": "Enfermagem",
        "subareas": [
          "Enfermagem em Saúde do Adulto e do Idoso",
          "Enfermagem em Saúde da Mulher",
          "Enfermagem em Saúde da Criança e do Adolescente",
          "Enfermagem em Saúde Mental",
          "Enfermagem em Doenças Emergentes, Reemergentes e Negligenciadas",
          "Enfermagem em Saúde Coletiva",
          "Enfermagem Fundamental",
          "Enfermagem na Gestão e Gerenciamento"
        ]
      },
      {
        "label": "Nutrição",
        "subareas": [
          "Bioquímica da Nutrição",
          "Dietética",
          "Análise Nutricional de População",
          "Desnutrição e Desenvolvimento Fisiológico"
        ]
      },
      {
        "label": "Saúde Coletiva",
        "subareas": [
          "Epidemiologia",
          "Saúde Pública",
          "Medicina Preventiva"
        ]
      },
      {
        "label": "Fonoaudiologia",
        "subareas": []
      },
      {
        "label": "Fisioterapia e Terapia Ocupacional",
        "subareas": []
      },
      {
        "label": "Educação Física",
        "subareas": []
      }
    ]
  },
  {
    "code": "AGR",
    "label": "Ciências Agrárias",
    "areas": [
      {
        "label": "Agronomia",
        "subareas": [
          "Ciência do Solo",
          "Fitossanidade",
          "Fitotecnia",
          "Floricultura, Parques e Jardins",
          "Agrometeorologia",
          "Extensão Rural"
        ]
      },
      {
        "label": "Recursos Florestais e Engenharia Florestal",
        "subareas": [
          "Silvicultura",
          "Manejo Florestal",
          "Técnicas e Operações Florestais",
          "Tecnologia e Utilização de Produtos Florestais",
          "Conservação da Natureza",
          "Energia de Biomassa Florestal"
        ]
      },
      {
        "label": "Engenharia Agrícola",
        "subareas": [
          "Máquinas e Implementos Agrícolas",
          "Engenharia de Água e Solo",
          "Engenharia de Processamento de Produtos Agrícolas",
          "Construções Rurais e Ambiência",
          "Energização Rural"
        ]
      },
      {
        "label": "Zootecnia",
        "subareas": [
          "Ecologia dos Animais Domésticos e Etologia",
          "Genética e Melhoramento dos Animais Domésticos",
          "Nutrição e Alimentação Animal",
          "Pastagem e Forragicultura",
          "Produção Animal"
        ]
      },
      {
        "label": "Medicina Veterinária",
        "subareas": [
          "Clínica e Cirurgia Animal",
          "Medicina Veterinária Preventiva",
          "Patologia Animal",
          "Reprodução Animal",
          "Inspeção de Produtos de Origem Animal"
        ]
      },
      {
        "label": "Recursos Pesqueiros e Engenharia de Pesca",
        "subareas": [
          "Recursos Pesqueiros Marinhos",
          "Recursos Pesqueiros de Águas Interiores",
          "Aqüicultura",
          "Engenharia de Pesca"
        ]
      },
      {
        "label": "Ciência e Tecnologia de Alimentos",
        "subareas": [
          "Ciência de Alimentos",
          "Tecnologia de Alimentos",
          "Engenharia de Alimentos"
        ]
      }
    ]
  },
  {
    "code": "SOC",
    "label": "Ciências Sociais Aplicadas",
    "areas": [
      {
        "label": "Direito",
        "subareas": [
          "Teoria do Direito",
          "Direito Público",
          "Direito Privado",
          "Direitos Especiais"
        ]
      },
      {
        "label": "Administração",
        "subareas": [
          "Administração de Empresas",
          "Administração Pública",
          "Administração de Setores Específicos",
          "Ciências Contábeis"
        ]
      },
      {
        "label": "Economia",
        "subareas": [
          "Teoria Econômica",
          "Métodos Quantitativos em Economia",
          "Economia Monetária e Fiscal",
          "Crescimento, Flutuações e Planejamento Econômico",
          "Economia Internacional",
          "Economia dos Recursos Humanos",
          "Economia Industrial",
          "Economia do Bem-Estar Social",
          "Economia Regional e Urbana",
          "Economias Agrária e dos Recursos Naturais"
        ]
      },
      {
        "label": "Arquitetura e Urbanismo",
        "subareas": [
          "Fundamentos de Arquitetura e Urbanismo",
          "Projeto de Arquitetura e Urbanismo",
          "Tecnologia de Arquitetura e Urbanismo",
          "Paisagismo"
        ]
      },
      {
        "label": "Planejamento Urbano e Regional",
        "subareas": [
          "Fundamentos do Planejamento Urbano e Regional",
          "Métodos e Técnicas do Planejamento Urbano e Regional",
          "Serviços Urbanos e Regionais"
        ]
      },
      {
        "label": "Demografia",
        "subareas": [
          "Distribuição Espacial",
          "Tendência Populacional",
          "Componentes da Dinâmica Demográfica",
          "Nupcialidade e Família",
          "Demografia Histórica",
          "Política Pública e População",
          "Fontes de Dados Demográficos"
        ]
      },
      {
        "label": "Ciência da Informação",
        "subareas": [
          "Teoria da Informação",
          "Biblioteconomia",
          "Arquivologia"
        ]
      },
      {
        "label": "Museologia",
        "subareas": []
      },
      {
        "label": "Comunicação",
        "subareas": [
          "Teoria da Comunicação",
          "Jornalismo e Editoração",
          "Rádio e Televisão",
          "Relações Públicas e Propaganda",
          "Comunicação Visual"
        ]
      },
      {
        "label": "Serviço Social",
        "subareas": [
          "Fundamentos do Serviço Social",
          "Serviço Social Aplicado"
        ]
      },
      {
        "label": "Economia Doméstica",
        "subareas": []
      },
      {
        "label": "Desenho Industrial",
        "subareas": [
          "Programação Visual",
          "Desenho de Produto"
        ]
      },
      {
        "label": "Turismo",
        "subareas": []
      }
    ]
  },
  {
    "code": "HUM",
    "label": "Ciências Humanas",
    "areas": [
      {
        "label": "Filosofia",
        "subareas": [
          "História da Filosofia",
          "Metafísica",
          "Lógica",
          "Ética",
          "Epistemologia",
          "Filosofia Brasileira",
          "Estética e Filosofia da Arte"
        ]
      },
      {
        "label": "Sociologia",
        "subareas": [
          "Fundamentos da Sociologia",
          "Sociologia do Conhecimento",
          "Sociologia do Desenvolvimento",
          "Sociologia Urbana",
          "Sociologia Rural",
          "Sociologia da Saúde",
          "Outras Sociologias Específicas"
        ]
      },
      {
        "label": "Antropologia",
        "subareas": [
          "Teoria Antropológica",
          "Etnologia Indígena",
          "Antropologia Urbana",
          "Antropologia Rural",
          "Antropologia das Populações Afro-Brasileiras"
        ]
      },
      {
        "label": "Arqueologia",
        "subareas": [
          "Teoria e Método em Arqueologia",
          "Arqueologia Pré-Histórica",
          "Arqueologia Histórica"
        ]
      },
      {
        "label": "História",
        "subareas": [
          "Teoria e Filosofia da História",
          "História Antiga e Medieval",
          "História Moderna e Contemporânea",
          "História da América",
          "História do Brasil",
          "História das Ciências"
        ]
      },
      {
        "label": "Geografia",
        "subareas": [
          "Geografia Humana",
          "Geografia Regional"
        ]
      },
      {
        "label": "Psicologia",
        "subareas": [
          "Fundamentos e Medidas da Psicologia",
          "Psicologia Experimental",
          "Psicologia Fisiológica",
          "Psicologia Comparativa",
          "Psicologia Social",
          "Psicologia Cognitiva",
          "Psicologia do Desenvolvimento Humano",
          "Psicologia do Ensino e da Aprendizagem",
          "Psicologia do Trabalho e Organizacional",
          "Tratamento e Prevenção Psicológica"
        ]
      },
      {
        "label": "Educação",
        "subareas": [
          "Fundamentos da Educação",
          "Administração Educacional",
          "Planejamento e Avaliação Educacional",
          "Ensino-Aprendizagem",
          "Currículo",
          "Orientação e Aconselhamento",
          "Tópicos Específicos de Educação"
        ]
      },
      {
        "label": "Ciência Política",
        "subareas": [
          "Teoria Política",
          "Estado e Governo",
          "Comportamento Político",
          "Políticas Públicas",
          "Política Internacional"
        ]
      },
      {
        "label": "Teologia",
        "subareas": [
          "História das Teologias e Religiões",
          "Teologia Prática",
          "Teologia Fundamental Sistemática",
          "Ciências da Religião Aplicada",
          "Ciências da Linguagem Religiosa",
          "Ciências Empíricas da Religião",
          "Epistemologia das Ciências da Religião",
          "Tradições e Escrituras Sagradas"
        ]
      }
    ]
  },
  {
    "code": "LIN",
    "label": "Linguística, Letras e Artes",
    "areas": [
      {
        "label": "Lingüística",
        "subareas": [
          "Teoria e Análise Lingüística",
          "Filosofia da Linguagem",
          "Lingüística Histórica",
          "Sociolingüística e Dialetologia",
          "Psicolingüística",
          "Lingüística Aplicada"
        ]
      },
      {
        "label": "Letras",
        "subareas": [
          "Língua Portuguesa",
          "Línguas Estrangeiras Modernas",
          "Línguas Clássicas",
          "Línguas Indígenas",
          "Teoria Literária",
          "Literatura Brasileira",
          "Outras Literaturas Vernáculas",
          "Literaturas Estrangeiras Modernas",
          "Literaturas Clássicas",
          "Literatura Comparada"
        ]
      },
      {
        "label": "Artes",
        "subareas": [
          "Fundamentos e Crítica das Artes",
          "Artes Plásticas",
          "Música",
          "Dança",
          "Teatro",
          "Ópera",
          "Fotografia",
          "Cinema",
          "Artes do Vídeo",
          "Educação Artística"
        ]
      }
    ]
  }
];
