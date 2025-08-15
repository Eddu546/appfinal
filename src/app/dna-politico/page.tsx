'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';

interface PoliticalQuestion {
  id: number;
  question: string;
  options: {
    id: string;
    text: string;
    weight: {
      left: number;
      right: number;
      liberal: number;
      conservative: number;
    };
  }[];
}

interface Parliamentarian {
  id: number;
  nome: string;
  siglaPartido: string;
  siglaUf: string;
  urlFoto?: string;
  eficaciaLegislativa: number;
  responsabilidadeFiscal: number;
  lealdadePartidaria: number;
  presencaParticipacao: number;
  politicalProfile?: {
    leftRight: number; // -100 (left) to 100 (right)
    liberalConservative: number; // -100 (liberal) to 100 (conservative)
  };
}

const politicalQuestions: PoliticalQuestion[] = [
  {
    id: 1,
    question: "O governo deve aumentar os impostos para os mais ricos e reduzir para os mais pobres?",
    options: [
      {
        id: "sim",
        text: "Sim, isso reduz a desigualdade social",
        weight: { left: 80, right: -80, liberal: 60, conservative: -60 }
      },
      {
        id: "nao",
        text: "Não, isso desestimula a economia",
        weight: { left: -80, right: 80, liberal: -60, conservative: 60 }
      },
      {
        id: "parcial",
        text: "Depende da situação econômica atual",
        weight: { left: 20, right: 20, liberal: 10, conservative: 10 }
      }
    ]
  },
  {
    id: 2,
    question: "O Estado deve intervir mais na economia?",
    options: [
      {
        id: "sim",
        text: "Sim, o Estado deve regular e controlar setores estratégicos",
        weight: { left: 90, right: -90, liberal: 40, conservative: -40 }
      },
      {
        id: "nao",
        text: "Não, o mercado deve ser livre",
        weight: { left: -90, right: 90, liberal: -40, conservative: 40 }
      },
      {
        id: "moderado",
        text: "Apenas em setores essenciais (saúde, educação, etc)",
        weight: { left: 30, right: -30, liberal: 20, conservative: -20 }
      }
    ]
  },
  {
    id: 3,
    question: "Como você vê as questões de costumes (aborto, casamento gay, etc)?",
    options: [
      {
        id: "liberal",
        text: "O Estado não deve interferir nas escolhas individuais",
        weight: { left: 40, right: -40, liberal: 90, conservative: -90 }
      },
      {
        id: "conservador",
        text: "Devemos seguir valores tradicionais e religiosos",
        weight: { left: -40, right: 40, liberal: -90, conservative: 90 }
      },
      {
        id: "moderado",
        text: "Caso a caso, com respeito à diversidade",
        weight: { left: 10, right: -10, liberal: 20, conservative: -20 }
      }
    ]
  },
  {
    id: 4,
    question: "O Brasil deve priorizar:",
    options: [
      {
        id: "social",
        text: "Programas sociais e redução da desigualdade",
        weight: { left: 85, right: -85, liberal: 50, conservative: -50 }
      },
      {
        id: "economico",
        text: "Crescimento econômico e empreendedorismo",
        weight: { left: -85, right: 85, liberal: -50, conservative: 50 }
      },
      {
        id: "equilibrio",
        text: "Equilíbrio entre crescimento e inclusão social",
        weight: { left: 20, right: 20, liberal: 15, conservative: 15 }
      }
    ]
  },
  {
    id: 5,
    question: "Sobre a segurança pública:",
    options: [
      {
        id: "reforma",
        text: "Precisamos de reformas estruturais e sociais",
        weight: { left: 70, right: -70, liberal: 60, conservative: -60 }
      },
      {
        id: "dureza",
        text: "Leis mais duras e maior poder policial",
        weight: { left: -70, right: 70, liberal: -60, conservative: 60 }
      },
      {
        id: "integrado",
        text: "Abordagem integrada: prevenção + repressão",
        weight: { left: 20, right: 20, liberal: 15, conservative: 15 }
      }
    ]
  },
  {
    id: 6,
    question: "Como você vê o papel das empresas estrangeiras no Brasil?",
    options: [
      {
        id: "controle",
        text: "Devem ter restrições e controle estatal",
        weight: { left: 75, right: -75, liberal: 30, conservative: -30 }
      },
      {
        id: "abertura",
        text: "Livre mercado, bem-vindas com regras claras",
        weight: { left: -75, right: 75, liberal: -30, conservative: 30 }
      },
      {
        id: "estrategico",
        text: "Setores estratégicos sob controle nacional",
        weight: { left: 40, right: -40, liberal: 20, conservative: -20 }
      }
    ]
  },
  {
    id: 7,
    question: "Sobre o meio ambiente:",
    options: [
      {
        id: "prioridade",
        text: "Proteção ambiental acima de interesses econômicos",
        weight: { left: 80, right: -80, liberal: 70, conservative: -70 }
      },
      {
        id: "equilibrio",
        text: "Equilíbrio entre desenvolvimento e sustentabilidade",
        weight: { left: 20, right: 20, liberal: 25, conservative: 25 }
      },
      {
        id: "economico",
        text: "Desenvolvimento econômico tem prioridade",
        weight: { left: -80, right: 80, liberal: -70, conservative: 70 }
      }
    ]
  },
  {
    id: 8,
    question: "Sobre o sistema de saúde:",
    options: [
      {
        id: "publico",
        text: "Sistema 100% público e universal",
        weight: { left: 90, right: -90, liberal: 80, conservative: -80 }
      },
      {
        id: "misto",
        text: "Sistema misto com participação privada",
        weight: { left: 30, right: -30, liberal: 20, conservative: -20 }
      },
      {
        id: "privado",
        text: "Maior participação do setor privado",
        weight: { left: -90, right: 90, liberal: -80, conservative: 80 }
      }
    ]
  }
];

export default function DnaPoliticoPage() {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: string }>({});
  const [politicalProfile, setPoliticalProfile] = useState<{
    leftRight: number;
    liberalConservative: number;
  } | null>(null);
  const [matches, setMatches] = useState<Parliamentarian[]>([]);
  const [deputados, setDeputados] = useState<Parliamentarian[]>([]);
  const [senadores, setSenadores] = useState<Parliamentarian[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchParliamentarians();
  }, []);

  const fetchParliamentarians = async () => {
    try {
      const [deputadosResponse, senadoresResponse] = await Promise.all([
        fetch('/api/kpi/deputados?limit=100'),
        fetch('/api/kpi/senadores?limit=100'),
      ]);

      const deputadosData = await deputadosResponse.json();
      const senadoresData = await senadoresResponse.json();

      // Add mock political profiles to parliamentarians
      const deputadosWithProfiles = (deputadosData.data || []).map((dep: any) => ({
        ...dep,
        politicalProfile: generateMockPoliticalProfile(dep.siglaPartido)
      }));

      const senadoresWithProfiles = (senadoresData.data || []).map((sen: any) => ({
        ...sen,
        politicalProfile: generateMockPoliticalProfile(sen.siglaPartido)
      }));

      setDeputados(deputadosWithProfiles);
      setSenadores(senadoresWithProfiles);
    } catch (error) {
      console.error('Error fetching parliamentarians:', error);
    }
  };

  const generateMockPoliticalProfile = (party: string) => {
    // Generate mock political profiles based on party
    const profiles: { [key: string]: { leftRight: number; liberalConservative: number } } = {
      'PT': { leftRight: -80, liberalConservative: 60 },
      'PSOL': { leftRight: -90, liberalConservative: 80 },
      'PCdoB': { leftRight: -85, liberalConservative: 70 },
      'PSB': { leftRight: -60, liberalConservative: 50 },
      'MDB': { leftRight: 10, liberalConservative: 20 },
      'PSDB': { leftRight: 30, liberalConservative: 40 },
      'DEM': { leftRight: 50, liberalConservative: 60 },
      'UNIÃO': { leftRight: 70, liberalConservative: 80 },
      'PL': { leftRight: 80, liberalConservative: 90 },
      'PP': { leftRight: 40, liberalConservative: 70 },
      'REPUBLICANOS': { leftRight: 60, liberalConservative: 85 },
      'PSC': { leftRight: 70, liberalConservative: 90 },
      'AVANTE': { leftRight: 20, liberalConservative: 30 },
      'SOLIDARIEDADE': { leftRight: -30, liberalConservative: 40 },
      'PODEMOS': { leftRight: 10, liberalConservative: 50 },
    };

    return profiles[party] || { leftRight: 0, liberalConservative: 0 };
  };

  const handleAnswer = (questionId: number, answerId: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answerId
    }));
  };

  const calculateProfile = () => {
    let leftRight = 0;
    let liberalConservative = 0;

    Object.entries(answers).forEach(([questionId, answerId]) => {
      const question = politicalQuestions.find(q => q.id === parseInt(questionId));
      if (question) {
        const selectedOption = question.options.find(opt => opt.id === answerId);
        if (selectedOption) {
          leftRight += selectedOption.weight.leftRight;
          liberalConservative += selectedOption.weight.liberalConservative;
        }
      }
    });

    // Normalize to -100 to 100 scale
    const maxPossibleScore = politicalQuestions.length * 100;
    leftRight = (leftRight / maxPossibleScore) * 100;
    liberalConservative = (liberalConservative / maxPossibleScore) * 100;

    // Clamp values
    leftRight = Math.max(-100, Math.min(100, leftRight));
    liberalConservative = Math.max(-100, Math.min(100, liberalConservative));

    return { leftRight, liberalConservative };
  };

  const findMatches = (profile: { leftRight: number; liberalConservative: number }) => {
    const allParliamentarians = [...deputados, ...senadores];
    
    return allParliamentarians
      .map(parliamentarian => ({
        ...parliamentarian,
        distance: Math.sqrt(
          Math.pow((parliamentarian.politicalProfile?.leftRight || 0) - profile.leftRight, 2) +
          Math.pow((parliamentarian.politicalProfile?.liberalConservative || 0) - profile.liberalConservative, 2)
        )
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 10);
  };

  const handleSubmitQuiz = () => {
    setLoading(true);
    
    setTimeout(() => {
      const profile = calculateProfile();
      setPoliticalProfile(profile);
      
      const matches = findMatches(profile);
      setMatches(matches);
      
      setLoading(false);
    }, 1000);
  };

  const resetQuiz = () => {
    setCurrentQuestion(0);
    setAnswers({});
    setPoliticalProfile(null);
    setMatches([]);
  };

  const getPoliticalLabel = (leftRight: number, liberalConservative: number) => {
    if (leftRight < -50 && liberalConservative > 50) return "Esquerda Liberal";
    if (leftRight < -50 && liberalConservative < -50) return "Esquerda Conservadora";
    if (leftRight > 50 && liberalConservative > 50) return "Direita Liberal";
    if (leftRight > 50 && liberalConservative < -50) return "Direita Conservadora";
    if (Math.abs(leftRight) < 30 && Math.abs(liberalConservative) < 30) return "Centro";
    if (leftRight < -30) return "Esquerda";
    if (leftRight > 30) return "Direita";
    if (liberalConservative > 30) return "Liberal";
    if (liberalConservative < -30) return "Conservador";
    return "Centro";
  };

  const getProfileColor = (value: number) => {
    if (value > 50) return "text-red-600";
    if (value < -50) return "text-blue-600";
    return "text-green-600";
  };

  const progress = ((Object.keys(answers).length) / politicalQuestions.length) * 100;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-lg">Analisando seu perfil político...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 space-y-6">
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-bold">Meu DNA Político</CardTitle>
          <CardDescription className="text-lg">
            Descubra qual parlamentar mais combina com seu perfil político
          </CardDescription>
        </CardHeader>
      </Card>

      {!politicalProfile ? (
        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Questionário Político</CardTitle>
              <Badge variant="outline">
                Questão {currentQuestion + 1} de {politicalQuestions.length}
              </Badge>
            </div>
            <Progress value={progress} className="w-full" />
          </CardHeader>
          <CardContent className="space-y-6">
            {currentQuestion < politicalQuestions.length ? (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">
                  {politicalQuestions[currentQuestion].question}
                </h3>
                <RadioGroup
                  value={answers[politicalQuestions[currentQuestion].id] || ""}
                  onValueChange={(value) => handleAnswer(politicalQuestions[currentQuestion].id, value)}
                  className="space-y-3"
                >
                  {politicalQuestions[currentQuestion].options.map((option) => (
                    <div key={option.id} className="flex items-center space-x-2">
                      <RadioGroupItem value={option.id} id={option.id} />
                      <Label htmlFor={option.id} className="cursor-pointer">
                        {option.text}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
                <div className="flex justify-between">
                  <Button
                    variant="outline"
                    onClick={() => setCurrentQuestion(prev => Math.max(0, prev - 1))}
                    disabled={currentQuestion === 0}
                  >
                    Anterior
                  </Button>
                  <Button
                    onClick={() => setCurrentQuestion(prev => Math.min(politicalQuestions.length - 1, prev + 1))}
                    disabled={!answers[politicalQuestions[currentQuestion].id]}
                  >
                    {currentQuestion === politicalQuestions.length - 1 ? "Finalizar" : "Próxima"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center space-y-4">
                <h3 className="text-lg font-semibold">Questionário Concluído!</h3>
                <p className="text-muted-foreground">
                  Você respondeu todas as {politicalQuestions.length} questões.
                </p>
                <Button onClick={handleSubmitQuiz} size="lg">
                  Descubra Seu DNA Político
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Seu Perfil Político</CardTitle>
              <CardDescription>
                Baseado nas suas respostas, este é seu posicionamento político
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold mb-2">
                    <span className={getProfileColor(politicalProfile.leftRight)}>
                      {politicalProfile.leftRight > 0 ? '+' : ''}{politicalProfile.leftRight.toFixed(0)}
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground">Esquerda ← → Direita</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold mb-2">
                    <span className={getProfileColor(politicalProfile.liberalConservative)}>
                      {politicalProfile.liberalConservative > 0 ? '+' : ''}{politicalProfile.liberalConservative.toFixed(0)}
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground">Liberal ← → Conservador</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold mb-2">
                    {getPoliticalLabel(politicalProfile.leftRight, politicalProfile.liberalConservative)}
                  </div>
                  <div className="text-sm text-muted-foreground">Seu perfil</div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Parlamentares com Perfil Semelhante</CardTitle>
              <CardDescription>
                Os parlamentares cujo perfil político mais se aproxima do seu
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {matches.map((parliamentarian, index) => (
                  <Card key={parliamentarian.id} className="p-4">
                    <div className="flex items-center space-x-4">
                      <Avatar className="w-16 h-16">
                        <AvatarImage src={parliamentarian.urlFoto} alt={parliamentarian.nome} />
                        <AvatarFallback>
                          {parliamentarian.nome.split(' ').map(n => n[0]).join('').substring(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <h4 className="font-semibold">{parliamentarian.nome}</h4>
                        <p className="text-sm text-muted-foreground">
                          {parliamentarian.siglaPartido}/{parliamentarian.siglaUf}
                        </p>
                        <div className="flex gap-2 mt-2">
                          <Badge variant="outline">
                            #{index + 1} match
                          </Badge>
                          <Badge variant="secondary">
                            {((parliamentarian.eficaciaLegislativa + parliamentarian.responsabilidadeFiscal + parliamentarian.lealdadePartidaria + parliamentarian.presencaParticipacao) / 4).toFixed(1)}% KPI
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>

          <div className="text-center">
            <Button onClick={resetQuiz} variant="outline">
              Refazer Questionário
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}