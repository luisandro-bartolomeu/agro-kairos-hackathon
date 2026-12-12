// Dicionário Português (pt-AO). As chaves têm de coincidir com en.js (teste de paridade).
// Interpolação: {nome}. Nomes técnicos da API e o nome da marca não se traduzem.

const pt = {
  common: {
    retry: 'Tentar novamente',
    checkAgain: 'Verificar novamente',
  },
  documentTitle: {
    consultation: 'Consulta agrícola',
    map: 'Mapa Interactivo de Angola',
    cycle: 'Ciclo Anual de Sementeira',
    notFound: 'Página não encontrada',
  },
  skipLink: 'Saltar para o conteúdo',
  header: {
    homeLink: '— página inicial',
    navLabel: 'Principal',
    navMobileLabel: 'Principal (telemóvel)',
    menuOpen: 'Menu',
    menuClose: 'Fechar',
    cta: 'Iniciar consulta',
    ctaMobile: 'Iniciar consulta agrícola',
  },
  nav: {
    home: 'Início',
    whoIsItFor: 'Para quem é',
    howItWorks: 'Como funciona',
    scenarios: 'Cenários',
    insights: 'Descobertas',
    sources: 'Fontes de dados',
    map: 'Mapa',
    cycle: 'Ciclo',
  },
  workspace: {
    navLabel: 'Modos de consulta agrícola',
    mapTab: 'Mapa interactivo',
    cycleTab: 'Ciclo de sementeira',
    consultationTab: 'Consulta tradicional',
  },
  language: {
    selectorLabel: 'Idioma',
    changed: 'Idioma alterado para Português.',
  },
  demo: {
    regionLabel: 'Modo de demonstração',
    title: 'Modo de demonstração',
    body: 'Os resultados são respostas reais do serviço de avaliação, gravadas em {date}. Não representam condições actuais e não são actualizados.',
    available: 'Consultas disponíveis:',
    assessmentOnly: 'só avaliação técnica',
  },
  suggestion: {
    regionLabel: 'Sugestão de idioma',
    title: 'Prefere ver o site em português?',
    accept: 'Mudar para Português',
    dismiss: 'Manter English',
  },
  footer: {
    tagline: 'Inteligência agroclimática para apoiar decisões agrícolas em Angola.',
    navLabel: 'Rodapé',
    navHeading: 'Navegar',
    consultation: 'Consulta agrícola',
    dataHeading: 'Dados',
    advisoryTerm: 'Avaliações e recomendações',
    advisoryDescription: 'Fontes: NASA GPM IMERG, NASA POWER e Open-Meteo.',
    trendsTerm: 'Tendências históricas',
    trendsDescription: 'Análise de tendências NASA POWER (MERRA-2) — em preparação.',
    disclaimer:
      'Projecto desenvolvido no âmbito do NASA Space Apps Challenge 2026. O AgroKairos não é um serviço oficial da NASA.',
    decisionSupport: 'Ferramenta de apoio à decisão — não garante resultados agrícolas.',
  },
  home: {
    hero: {
      question: 'O calendário agrícola de sempre ainda é fiável?',
      lead: 'Uma plataforma de apoio à decisão agrícola que apresenta os indicadores agroclimáticos disponibilizados pelo sistema, como a chuva e a humidade do solo, para ajudar a decidir quando semear.',
      cta: 'Iniciar consulta agrícola',
      watchVideo: 'Ver vídeo demo',
      videoModalTitle: 'Vídeo resumo do projecto AgroKairos',
      videoModalClose: 'Fechar vídeo',
      videoOpenExternal: 'Abrir no YouTube',
      radar: {
        eyebrow: 'Linha de base NASA · 2000–2024',
        mapLabel: 'Mapa interactivo das províncias piloto de Angola',
        windowLabel: 'Referência de Novembro · 25 anos',
        rainLabel: 'Chuva média Nov',
        moistureLabel: 'Humidade raiz',
        successLabel: 'Aptidão Sem. 47',
        openMap: 'Abrir mapa e satélite',
      },
    },
    about: {
      title: 'Informação agroclimática para decidir quando semear',
      paragraph1:
        'O calendário agrícola tradicional orienta a sementeira no Planalto Central há gerações. O AgroKairos parte de uma pergunta simples: as condições deste momento acompanham esse calendário?',
      paragraph2:
        'Para cada província e cultura, a plataforma consulta um serviço de avaliação agroclimática e apresenta o resultado de forma clara: uma classificação, um nível de confiança, os indicadores em que se baseia e orientações práticas para o terreno.',
      indicatorsHeading: 'Indicadores considerados',
    },
    howItWorks: {
      title: 'Três passos, do terreno à recomendação',
      stepPrefix: 'Passo {number}: ',
      step1Title: 'Seleccionar a província e a cultura',
      step1Text:
        'Escolha a província onde vai semear e a cultura que pretende instalar. As opções disponíveis são fornecidas pelo serviço.',
      step2Title: 'Analisar as condições agroclimáticas',
      step2Text:
        'O serviço analisa indicadores agroclimáticos, como a chuva e a humidade do solo na zona das raízes, e devolve uma classificação para a província e a cultura escolhidas.',
      step3Title: 'Consultar a recomendação',
      step3Text:
        'Recebe uma classificação, um nível de confiança e orientações práticas. O nível de confiança é uma pontuação do sistema, não uma garantia de sucesso.',
      statusListLabel: 'Classificações possíveis',
      ctaPrompt: 'Pronto para avaliar as condições da sua zona?',
      researchPaperCta: 'Como funciona o estudo (HTML)',
      cta: 'Iniciar consulta agrícola',
    },
    sources: {
      title: 'De onde vêm os dados, e o que ainda não sabemos',
      sourcesHeading: 'Fontes de dados',
      available: 'Disponível',
      pending: 'Em preparação',
      serviceTitle: 'Serviço de avaliação do AgroKairos',
      serviceText:
        'Devolve a classificação de sementeira, o nível de confiança e os indicadores da consulta, combinando a série histórica NASA POWER de 25 anos, dados NASA GPM IMERG V07, Open-Meteo e perfis das culturas, além de visualização Sentinel-2 (10 m) e NASA GIBS SMAP L4 (~9 km) no mapa. Quando dados recentes não estão disponíveis, recorre à climatologia histórica NASA POWER e assinala-o no relatório.',
      trendsTitle: 'Tendências agroclimáticas históricas',
      trendsText:
        'Análise de tendências de longo prazo a partir de dados de reanálise — um produto de modelo, não uma medição directa. Ainda não está disponível na plataforma.',
      paperEyebrow: 'Documento científico · Caderno de pesquisa (HTML)',
      paperTitle: 'Estudo exploratório completo: Bié, Huambo e Huíla (24 épocas)',
      paperBody:
        'Explica em detalhe como o AgroKairos avalia o início das chuvas, falsos começos (IMERG V07 vs NASA POWER), testes estatísticos FDR, limites do estudo e conclusões — não substitui estações INAMET nem técnicos de extensão locais.',
      paperLink: 'Abrir caderno científico completo (HTML)',
      natureHeading: 'Natureza da plataforma',
      nature1: 'É uma ferramenta de apoio à decisão. Não garante o sucesso da sementeira.',
      nature2:
        'O nível de confiança é uma pontuação atribuída pelo sistema, não uma probabilidade confirmada.',
      nature3:
        'O texto da recomendação é produzido automaticamente pelo serviço de avaliação, a partir dos indicadores desta consulta. Pode ser redigido com recurso a inteligência artificial generativa ou a partir de um modelo de texto fixo, e a redacção pode variar entre consultas. Não substitui o aconselhamento de um técnico de extensão agrícola.',
      nature4:
        'Não substitui o conhecimento local nem o acompanhamento de técnicos de extensão agrícola.',
    },
    whoIsItFor: {
      pill: 'Os nossos utilizadores',
      titleHighlight: 'Para quem',
      titleRest: 'é o AgroKairos?',
      imageAlt: 'Técnico de extensão agrícola e agricultora no Planalto Central de Angola a verificar a humidade do solo na lavra de milho.',
      imageCaption: 'Planalto Central · Huambo, Bié e Huíla',
      audience1Title: 'Agricultores e Cooperativas',
      audience1Text:
        'Decisão clara entre Favorável, Aguardar ou Não plantar — com resumo em áudio por voz para apoiar quem prefere ouvir em vez de interpretar gráficos.',
      audience2Title: 'Técnicos de Extensão Rural',
      audience2Text:
        'Consulta por província e coordenadas municipais com humidade na zona da raiz, curvas históricas de falsa partida e justificações agronómicas.',
      audience3Title: 'Planeadores e Projectos Agrícolas',
      audience3Text:
        'Comparação visual das 3 províncias piloto e calendário anual de 52 semanas ancorado em 25 anos de dados NASA.',
    },
    scenarios: {
      pill: 'Casos reais em Angola',
      titleHighlight: 'Cenários reais',
      titleRest: 'no Planalto Central',
      note: 'Nota: os cenários abaixo ligam directamente ao mapa e ao ciclo interactivo; os resultados são de apoio exploratório e não substituem validação agronómica local.',
      casePrefix: 'Caso {number}',
      focusLabel: 'Foco agronómico:',
      riskLabel: 'Risco monitorizado:',
      openMap: 'Explorar no Mapa',
      openCycle: 'Ver Ciclo Anual',
      prevCase: 'Cenário anterior',
      nextCase: 'Próximo cenário',
      items: {
        case1: {
          title: 'Milho na Caála — início das chuvas (Huambo)',
          focus: 'Cultura: Milho · Município: Caála (1.700 m)',
          description:
            'Avaliação conjunta da humidade na zona radicular e das primeiras chuvas regulares para apoiar a decisão de semear com menor risco de perda.',
          risk: 'Semear antes da consolidação hídrica pode obrigar a replante dispendioso.',
        },
        case2: {
          title: 'Feijão no Kuito — alerta de falsa partida (Bié)',
          focus: 'Cultura: Feijão · Município: Kuito',
          description:
            'Consulta da série histórica IMERG V07 de 24 épocas para enquadrar chuvas isoladas e proteger o produtor contra estiagens logo após a germinação.',
          risk: 'Falsa partida hídrica pode comprometer a germinação inicial do feijão.',
        },
        case3: {
          title: 'Soja na Matala — planeamento de safra (Huíla)',
          focus: 'Cultura: Soja · Município: Matala',
          description:
            'Consulta da janela histórica recomendada e do calendário mensal por fases para organizar a preparação de terras, sementes e mão-de-obra com antecedência.',
          risk: 'Na Huíla os dados históricos registam maior variabilidade (38% de falsos inícios), exigindo cautela redobrada.',
        },
      },
    },
    insights: {
      pill: 'Visão científica',
      titleHighlight: 'Descobertas da Missão:',
      titleRest: 'Ciência espacial no campo',
      cardTitle: 'Principais Pilares do AgroKairos',
      item1Title: '25 Anos NASA POWER',
      item1Text:
        'Série histórica de 2000 a 2024 calibrada para Huambo, Bié e Huíla, enquadrando as condições da data face ao histórico regional.',
      item2Title: 'Risco de Falsa Partida',
      item2Text:
        'Curvas históricas NASA GPM IMERG V07 (24 épocas) ajudam a identificar janelas propensas a falsos começos no início das chuvas.',
      item3Title: 'Escala Municipal',
      item3Text:
        'Indicadores meteorológicos recentes pelas coordenadas de cada município do Planalto Central, complementados pela linha de base provincial.',
      item4Title: 'Acessível por Voz (IA)',
      item4Text:
        'Resumo falado gerado automaticamente em linguagem simples e guia passo a passo para apoiar utilizadores com baixa visão ou leitura limitada.',
    },
  },
  status: {
    FAVORAVEL: 'Favorável',
    AGUARDAR: 'Aguardar',
    DESFAVORAVEL: 'Desfavorável',
    unknown: 'Estado não reconhecido',
    missing: 'Estado indisponível',
  },
  metrics: {
    chuva_acumulada_recente_mm: {
      label: 'Chuva acumulada recente',
      description:
        'Chuva acumulada antes da data consultada, segundo o serviço. Pode ser um valor de referência, e não uma medição.',
    },
    humidade_solo_raiz: {
      label: 'Humidade do solo na zona das raízes',
      description:
        'Água disponível na camada de solo onde a raiz se desenvolve, segundo o serviço, numa escala de 0 a 1 (aqui em percentagem). Pode ser um valor de referência, e não uma medição.',
    },
    previsao_7dias_mm: {
      label: 'Precipitação média histórica (7 dias)',
      description:
        'Média histórica de precipitação para este período, com indicação dos anos utilizados (2000–2024).',
    },
  },
  consultation: {
    eyebrow: 'Consulta agrícola',
    title: 'Avaliar as condições para semear',
    lead: 'Seleccione a província, o município, a cultura e a data para consultar as condições de sementeira.',
    form: {
      title: 'Dados da consulta',
      lead: 'Escolha o local, a cultura e a data.',
      loadingProvinces: 'A carregar as províncias do serviço…',
      loadingCrops: 'A carregar as culturas do serviço…',
      loadingBoth: 'A carregar as províncias e as culturas do serviço…',
      province: {
        label: 'Província',
        placeholder: 'Seleccione a província',
        loading: 'A carregar as províncias…',
        loadError: 'Não foi possível carregar as províncias.',
        empty: 'Não há províncias disponíveis de momento.',
      },
      municipality: {
        label: 'Município',
        hint: 'Opcional. Aumenta a precisão geográfica da consulta.',
        wholeProvince: 'Sede provincial / Toda a província',
        seat: '{name} (Sede)',
      },
      crop: {
        label: 'Cultura',
        placeholder: 'Seleccione a cultura',
        loading: 'A carregar as culturas…',
        loadError: 'Não foi possível carregar as culturas.',
        empty: 'Não há culturas disponíveis de momento.',
      },
      date: {
        label: 'Data da consulta para sementeira',
        hint: 'Pode escolher hoje ou outra data de planeamento.',
      },
      submit: 'Consultar Viabilidade',
      submitPending: 'A avaliar viabilidade…',
      submitUpdate: 'Actualizar Viabilidade',
      hintPending: 'A consulta está em curso. Aguarde a resposta do serviço.',
      hintCatalogs: 'Disponível quando as províncias e as culturas estiverem carregadas.',
      staleTitle: 'Dados alterados',
      staleBody:
        'O relatório ao lado mostra a consulta anterior ({consultation}). Seleccione «{action}» para obter um relatório com os novos dados.',
    },
  },
  validation: {
    provinceRequired: 'Seleccione uma província.',
    cropRequired: 'Seleccione uma cultura.',
    dateRequired: 'Indique a data da consulta.',
    dateInvalid: 'Indique uma data válida no formato AAAA-MM-DD.',
    provinceFromList: 'Seleccione uma província da lista.',
    cropFromList: 'Seleccione uma cultura da lista.',
  },
  errors: {
    inputTitle: 'Verifique os dados da consulta.',
    unexpectedTitle: 'Ocorreu um erro inesperado.',
    unexpectedDescription: 'Tente novamente. Se o problema continuar, volte mais tarde.',
    timeoutTitle: 'O servidor demorou demasiado a responder.',
    timeoutDescription:
      'O serviço pode estar a arrancar após um período sem utilização. Aguarde alguns instantes e tente novamente.',
    networkTitle: 'Não foi possível ligar ao servidor.',
    networkDescription: 'Verifique a sua ligação à Internet e tente novamente.',
    unsupportedLanguageTitle: 'O idioma pedido não é suportado por este serviço.',
    unsupportedLanguageDescription:
      'O serviço de avaliação não aceitou o idioma do pedido. Os dados da consulta não foram afectados. Mude o idioma da interface e volte a consultar, ou tente mais tarde.',
    validationTitle: 'Os dados da consulta não são válidos.',
    validationDescription:
      'Verifique a província, a cultura e a data seleccionadas e corrija o que for necessário antes de voltar a enviar.',
    badRequestTitle: 'O pedido não foi aceite pelo servidor.',
    badRequestDescription:
      'Verifique os dados da consulta e corrija o que for necessário antes de voltar a enviar.',
    notFoundTitle: 'A informação solicitada não foi encontrada.',
    notFoundDescription: 'O recurso poderá não estar disponível nesta versão do serviço.',
    demoUnavailableTitle: 'Esta consulta não está disponível no modo de demonstração.',
    demoUnavailableDescription:
      'Só as consultas gravadas indicadas no topo da página podem ser apresentadas.',
    unavailableTitle: 'O serviço está temporariamente indisponível.',
    unavailableDescription: 'Tente novamente dentro de alguns minutos.',
    malformedTitle: 'Não foi possível interpretar a resposta do servidor.',
    malformedDescription: 'Tente novamente dentro de alguns instantes.',
    serverTitle: 'O servidor encontrou um problema.',
    serverDescription: 'Tente novamente dentro de alguns instantes.',
    rejectedTitle: 'O pedido não foi aceite pelo servidor.',
    rejectedDescription: 'Reveja os dados da consulta e tente novamente.',
  },
  loading: {
    slow: 'Está a demorar mais do que o habitual. O serviço pode estar a arrancar depois de um período sem utilização — pode levar até dois minutos.',
  },
  results: {
    eyebrow: 'Resultado da Avaliação',
    emptyTitle: 'Ainda sem consulta',
    emptyBody:
      'Preencha a província, a cultura e a data pretendida, e seleccione «{action}». A recomendação e os indicadores de apoio à decisão serão apresentados aqui.',
    loadingTitle: 'A avaliar viabilidade…',
    loadingLabel: 'A consultar indicadores agroclimáticos…',
    errorTitle: 'Erro na consulta',
    errorNoticeTitle: 'Não foi possível obter a recomendação.',
    reportTitle: 'Relatório da consulta',
    mechanism:
      'Avaliação agrícola do motor de decisão: combina a linha de base NASA POWER de 25 anos, dados Open-Meteo e o perfil da cultura, para a cultura e o local indicados. Não inclui a avaliação IMERG do início da época das chuvas nem a janela de plantio, que são análises científicas independentes.',
    changeData: 'Alterar dados da consulta',
    staleTitle: 'Dados alterados no formulário',
    staleBody:
      'Os dados do formulário foram alterados. Seleccione «{action}» para obter a avaliação com os novos dados.',
    verdict: {
      FAVORAVEL: {
        title: 'Favorável para semeadura',
        description:
          'Segundo os indicadores desta consulta, o serviço classifica as condições como favoráveis à sementeira. É uma indicação de apoio à decisão, não uma garantia de germinação nem de colheita.',
      },
      AGUARDAR: {
        title: 'Aguardar antes de semear',
        description:
          'Segundo os indicadores desta consulta, o serviço ainda não classifica as condições como favoráveis à sementeira e indica que é preferível aguardar. Pode voltar a consultar mais tarde.',
      },
      DESFAVORAVEL: {
        title: 'Não recomendado / Desfavorável',
        description:
          'Segundo os indicadores desta consulta, o serviço classifica as condições como desfavoráveis à sementeira neste período. Antes de decidir, confirme as condições no terreno e, se possível, com um técnico de extensão agrícola.',
      },
      missingDescription:
        'O serviço não enviou o estado desta avaliação. Nenhuma classificação é assumida.',
      unknownDescription:
        'O serviço devolveu um estado que a plataforma não reconhece («{value}»). É apresentado sem interpretação.',
    },
    confidence: 'Nível de Confiança',
    confidenceUnavailable: 'Não disponível',
    // Espaço não separável (U+00A0) antes de «·»: o separador nunca começa uma linha.
    confidenceCaption: 'Pontuação de confiança do sistema · Não representa uma probabilidade',
    indicatorsTitle: 'Indicadores Agroclimáticos Chave',
    rainRecent: {
      label: 'Chuva Recente',
      caption: 'Acumulado recente registado para o período',
    },
    rootMoisture: {
      label: 'Humidade da Raiz',
      caption: 'Humidade disponível na zona da raiz',
    },
    forecastRain: {
      label: 'Precipitação média histórica',
      caption: 'Média histórica de precipitação para este período (2000–2024)',
    },
    recommendationTitle: 'Recomendação do serviço de avaliação',
    recommendationSubtitle:
      'Texto gerado automaticamente a partir dos indicadores do serviço, podendo recorrer a inteligência artificial.',
    detailsSummary: 'Ver detalhes e verificações agronómicas adicionais do modelo',
    triggersLabel: 'Gatilhos identificados: ',
    fallback: {
      confirmedTitle: 'Dados meteorológicos alternativos',
      confirmedBody:
        'Segundo a avaliação técnica, os dados meteorológicos em tempo real (Open-Meteo) não estavam disponíveis para esta consulta e o motor de decisão usou, como alternativa, a climatologia NASA POWER de 2000–2024. Os valores obtidos desta forma são expectativas históricas para a época do ano, não observações actuais nem previsões. A recomendação foi obtida num pedido separado, que não indica a origem dos seus dados; por isso, não é possível confirmar se os seus indicadores usaram a mesma alternativa.',
      confirmedBodyAssessment:
        'Segundo a avaliação técnica, os dados meteorológicos em tempo real (Open-Meteo) não estavam disponíveis para esta consulta e o motor de decisão usou, como alternativa, a climatologia NASA POWER de 2000–2024. Os valores obtidos desta forma são expectativas históricas para a época do ano, não observações actuais nem previsões. A avaliação técnica não indica quais dos seus indicadores usaram essa alternativa.',
      unconfirmedTitle: 'Origem dos dados por confirmar',
      evaluateUnavailable:
        'A avaliação técnica não está disponível, por isso não foi possível confirmar se foram usados dados meteorológicos em tempo real ou alternativos.',
      notIndicated:
        'A avaliação técnica não indicou se foram usados dados meteorológicos em tempo real ou alternativos.',
    },
    divergence: {
      recommendation: 'Recomendação',
      assessment: 'Avaliação técnica',
      field: 'Campo',
      status: 'Estado',
      confidence: 'Nível de confiança',
      tableCaption: 'Valores diferentes entre a recomendação e a avaliação técnica',
      statusTitle: 'A recomendação e a avaliação técnica indicam estados diferentes',
      statusBody:
        'Os dois resultados são apresentados tal como foram recebidos do serviço; a plataforma não escolhe entre eles. Antes de decidir, considere ambos e, se possível, confirme as condições no terreno.',
      valuesTitle: 'Os estados coincidem, mas alguns valores são diferentes',
      valuesBody:
        'A recomendação e a avaliação técnica indicam o mesmo estado, mas devolveram valores diferentes nos campos abaixo. Ambos são apresentados sem alterações.',
      notComparableTitle: 'Não foi possível comparar todos os valores',
      notComparableBody:
        'Um dos resultados não incluiu estes campos, por isso não foram comparados: {fields}. Isto não significa que os valores coincidam.',
      assessmentUnavailableTitle: 'Avaliação técnica indisponível',
      assessmentUnavailableBody:
        'Não foi possível obter a avaliação técnica, por isso a recomendação é apresentada sem essa comparação.',
      recommendationUnavailableTitle: 'Recomendação indisponível',
      recommendationUnavailableBody:
        'Não foi possível obter a recomendação. Mostramos abaixo apenas a avaliação técnica, identificada como tal; sem a recomendação, não é possível comparar os dois resultados.',
      assessmentStatusLabel: 'Estado segundo a avaliação técnica',
    },
    sourceLanguage: {
      recommendationTitle: 'A recomendação detalhada ainda não está disponível em Português.',
      justificationsTitle: 'As justificações técnicas ainda não estão disponíveis em Português.',
      body: 'Este texto é produzido pelo serviço de avaliação noutro idioma e ainda não foi traduzido. O texto original está disponível abaixo, para consulta.',
      recommendationBody:
        'Esta recomendação foi pedida ao serviço de avaliação em {source}. Pode pedi-la em português: o serviço gera-a de novo, por isso a redacção pode ser diferente. O texto pedido em {source} continua disponível abaixo.',
      requestInLanguage: 'Obter a recomendação em {language}',
      justificationsBody:
        'Estas justificações foram pedidas ao serviço de avaliação em {source}. Pode pedi-las em português: o serviço repete só a avaliação técnica. O texto em {source} continua disponível abaixo.',
      requestJustificationsInLanguage: 'Obter as justificações em {language}',
      viewOriginal: 'Ver o texto original ({language})',
    },
  },
  // Mecanismos científicos e motor IMERG. Preparado para a integração (D11): o IMERG e a janela de
  // plantio ainda não têm ecrã. Textos com significado científico: revisão humana obrigatória.
  mechanisms: {
    decisionEngine: {
      title: 'Avaliação agrícola (motor de decisão)',
      description:
        'Avaliação operacional por cultura e município, com a linha de base NASA POWER de 25 anos, dados Open-Meteo e perfis das culturas.',
    },
    imerg: {
      title: 'Início da época das chuvas (IMERG)',
      description:
        'Avaliação científica independente do início da época das chuvas e do risco de falso início, com dados NASA GPM IMERG V07.',
    },
    optimalPlanting: {
      title: 'Janela de plantio',
      description:
        'Informação de planeamento que combina indicadores IMERG e dados históricos NASA POWER. Indicativa; não é uma garantia de data.',
    },
  },
  imerg: {
    noDecision: {
      noReliableBasis: {
        title: 'Sem conclusão: dados IMERG insuficientes',
        body: 'Não há dados IMERG fiáveis suficientes para avaliar a época das chuvas actual. Isto não é uma indicação para plantar, aguardar ou não plantar. Consulte um técnico agrícola.',
      },
      outOfSeason: {
        title: 'Sem conclusão: fora da época das chuvas',
        body: 'A data indicada está fora da época das chuvas da região, por isso o motor IMERG não faz nenhuma indicação de plantio.',
      },
      unknown: {
        title: 'Resultado IMERG não reconhecido',
        body: 'O motor IMERG devolveu um resultado que a plataforma não reconhece. Não é apresentada nenhuma indicação de plantio.',
      },
      missing: {
        title: 'Resultado IMERG indisponível',
        body: 'A resposta do motor IMERG não indica nenhum resultado. Não é apresentada nenhuma indicação de plantio.',
      },
    },
  },
  cycle: {
    eyebrow: 'Mapa e ciclo agrícola',
    title: 'Mapa interactivo de Angola e ciclo anual de sementeira',
    lead: 'Explore as províncias e municípios do Planalto Central, alterne entre culturas e acompanhe as fases de semeadura ao longo do ano.',
    mapPage: {
      eyebrow: 'Mapa por cultura',
      title: 'Angola — províncias e municípios por cultura',
      lead: 'Escolha a província, o município e a cultura para consultar os indicadores na data seleccionada.',
      summaryLabel: 'Resumo da zona seleccionada no mapa',
      summaryEyebrow: 'Zona seleccionada',
      openCycleCta: 'Ver ciclo anual',
    },
    cyclePage: {
      eyebrow: 'Ciclo agrícola',
      title: 'Ciclo anual e probabilidade de semeadura',
      lead: 'Acompanhe as semanas e os meses mais favoráveis para semear ao longo do ano.',
    },
    controlsLabel: 'Selecção de cultura e data',
    cropLabel: 'Cultura',
    dateLabel: 'Data de referência',
    loading: 'A actualizar...',
    errorTitle: 'Não foi possível carregar todos os dados sazonais',
    errorBody: 'Verifique a ligação ao servidor e tente novamente dentro de momentos.',
    weekShort: 'Sem.',
    disclaimerFallback: 'Referência histórica (2000–2024 · NASA GPM IMERG e NASA POWER).',
    tier: {
      alta: 'Muita probabilidade de semeadura',
      media: 'Média (atenção a falsa partida)',
      baixa: 'Pouca probabilidade / fora de época',
    },
    map: {
      sectionLabel: 'Mapa interactivo de Angola',
      eyebrow: 'Mapa de Angola',
      titleNational: 'Angola — foco no Planalto Central',
      titleProvince: '{province} — {count} municípios',
      viewAngola: 'Toda Angola',
      svgLabelNational: 'Mapa de Angola com destaque para Huambo, Bié e Huíla',
      svgLabelProvince: 'Mapa municipal de {province}',
      noDataYet: 'Sem avaliação',
      clickHint: 'Clique numa província para ver os municípios',
      provinceWhole: 'Toda a província ({province})',
    },
    satellite: {
      openButton: 'Ver imagem real / solo',
      closeButton: 'Voltar ao mapa',
      viewLabel: 'Imagem real de satélite de {region}',
      layerTerrain: 'Imagem real (Satélite)',
      layerSoil: 'Humidade do solo (NASA)',
      terrainAlt: 'Fotografia aérea de satélite recente da região de {region}, {province}',
      soilAlt: 'Camada de humidade na zona da raiz via satélite NASA SMAP em {region}, {province}',
      loading: 'A carregar imagem real recente de satélite…',
      error: 'Não foi possível carregar a imagem de satélite neste momento.',
      sourceSentinel: 'Sentinel-2 (10 m) · {date} · {clouds}% nuvens',
      sourceTerrain: 'Mosaico de satélite · Esri World Imagery',
      sourceSoil: 'Humidade na raiz · NASA GIBS SMAP L4 (~9 km)',
      legendDry: '0,00',
      legendModerate: '0,25',
      legendWet: '0,35',
      legendVeryWet: '≥0,47 m³/m³',
      closeLegend: 'Fechar leitura da cor',
      hoverHint: 'Passe o rato nas cores para ler a humidade volumétrica (NASA SMAP)',
      tiers: {
        veryLow: {
          title: 'Humidade volumétrica muito baixa (< 0,10 m³/m³)',
          detail: 'Leitura física de solo muito seco na escala SMAP L4 (tons laranja).',
        },
        low: {
          title: 'Humidade volumétrica baixa (0,10–0,17 m³/m³)',
          detail: 'Teor reduzido de água volumétrica na zona da raiz (tons amarelo-limão).',
        },
        moderate: {
          title: 'Humidade volumétrica moderada (0,18–0,34 m³/m³)',
          detail: 'Teor intermédio de água na zona da raiz na escala oficial NASA SMAP (verde a verde-esmeralda).',
        },
        high: {
          title: 'Humidade volumétrica elevada (0,35–0,46 m³/m³)',
          detail: 'Teor elevado de água volumétrica no perfil radicular segundo o produto NASA SMAP (ciano).',
        },
        veryHigh: {
          title: 'Humidade volumétrica muito elevada (≥ 0,47 m³/m³)',
          detail: 'Teor de água muito alto na zona da raiz na escala NASA SMAP (azul a azul-escuro).',
        },
        nodata: {
          title: 'Sem leitura de solo neste ponto',
          detail: 'Corresponde a rio, oceano ou píxel sem cobertura SMAP disponível.',
        },
      },
    },
    ring: {
      sectionLabel: 'Anel do ciclo anual de sementeira',
      eyebrow: 'Roda do ciclo agrícola',
      title: 'Ciclo de {crop} em {province}',
      svgLabel: 'Roda circular de 52 semanas com probabilidade de semeadura para {crop} em {province}',
      seasonDay: 'Dia {day} da safra',
      weekLabel: 'Semana ISO {week}',
      optimalWindow: 'Janela recomendada',
      soilReserve: 'Reserva na raiz',
      certaintyNote: 'Série histórica NASA 2000–2024 (intervalo 5%–95%).',
    },
    calendar: {
      sectionLabel: 'Calendário mensal de probabilidade de sementeira',
      eyebrow: 'Calendário mensal por fases',
      prevMonth: 'Mês anterior',
      nextMonth: 'Mês seguinte',
    },
    drawer: {
      title: 'Período do ciclo seleccionado',
      liveStatus: 'Estado na data',
      liveMoisture: 'Humidade actual na raiz',
      liveRecentRain: 'Chuva recente (3–5 dias)',
      weekSuitability: 'Aptidão semanal',
      weeklyRain: 'Chuva semanal média',
      monthlyRainMean: 'Chuva mensal média',
      falseStartRisk: 'Risco de falsa partida (IMERG)',
      openingRainMin: 'Chuva de abertura e profundidade',
      openConsultation: 'Abrir consulta',
    },
  },
  notFound: {
    eyebrow: 'Erro 404',
    title: 'Página não encontrada',
    body: 'O endereço que procurou não existe ou foi alterado.',
    cta: 'Ir para a página inicial',
  },
  languageNames: {
    en: 'inglês',
    pt: 'português',
  },
  audioSummary: {
    listen: 'Ouvir resumo em áudio',
    loading: 'A gerar resumo em áudio…',
    stop: 'Parar áudio',
    error: 'Não foi possível gerar o resumo em áudio agora.',
    unsupportedSpeech: 'Este navegador não suporta leitura em voz alta.',
    transcriptToggle: 'Ler texto do áudio',
    syncedHint: 'Áudio sincronizado entre Mapa, Ciclo e Consulta para as mesmas escolhas.',
  },
  tour: {
    startButton: 'Guia rápido',
    startButtonAria: 'Abrir guia interactivo passo a passo desta página',
    dialogLabel: 'Guia interactivo da plataforma',
    stepCounter: 'Passo {current} de {total}',
    next: 'Seguinte',
    prev: 'Anterior',
    finish: 'Concluir',
    skip: 'Pular guia',
    speakStep: 'Ouvir',
    stopSpeakStep: 'Parar',
    steps: {
      tabsTitle: 'Alterne entre os três modos',
      tabsBody:
        'Use estes separadores para navegar entre o Mapa interactivo, o Ciclo anual de sementeira e a Consulta tradicional. As suas escolhas mantêm-se ligadas.',
      filtersTitle: 'Escolha a cultura e a data',
      filtersBody:
        'Seleccione aqui a cultura (Milho, Feijão, Soja, Mandioca ou Arroz), o local e a data que pretende planear.',
      mapTitle: 'Explore províncias e municípios',
      mapBody:
        'Clique numa província destacada no mapa (Huambo, Bié ou Huíla) para ampliar e seleccionar municípios individuais.',
      audioTitle: 'Prefere ouvir em vez de ler cores?',
      audioBody:
        'Clique em «Ouvir resumo em áudio» para escutar a decisão explicada em voz clara — com o mesmo texto entre Mapa, Ciclo e Consulta.',
      ringTitle: 'Roda do ciclo anual (52 semanas)',
      ringBody:
        'Os gomos mostram a aptidão histórica de 25 anos para cada semana do ano. O círculo central e o selo no topo mostram a avaliação para a data escolhida.',
      calendarTitle: 'Calendário mensal e detalhes',
      calendarBody:
        'Navegue pelos meses, escolha um dia específico e veja abaixo a humidade da raiz, chuva média e risco de falsa partida.',
      formTitle: 'Preencha os dados da consulta',
      formBody:
        'Seleccione a província, o município (opcional), a cultura e a data, depois carregue em «Consultar Viabilidade».',
      resultsTitle: 'Veja o veredito e ouça o resumo',
      resultsBody:
        'Aqui aparecem o estado (Favorável, Aguardar ou Desfavorável), a confiança, os indicadores, a recomendação completa e o botão de áudio.',
    },
  },
};

export default pt;
