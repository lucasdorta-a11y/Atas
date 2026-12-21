// Lista de e-mails autorizados a acessar o sistema Giro de Atas
// Total: 48 usuários autorizados
// Última atualização: 10/12/2026

export const AUTHORIZED_EMAILS = [
  'wagner.silva@fundacaobutantan.org.br',
  'vinicius.siqueira@fundacaobutantan.org.br',
  'v.ribeiro@fundacaobutantan.org.br',
  'tatiane.silva@fundacaobutantan.org.br',
  'tamires.montero@fundacaobutantan.org.br',
  'taisy.augusto@fundacaobutantan.org.br',
  'taise.santos@fundacaobutantan.org.br',
  'suellen.lins@fundacaobutantan.org.br',
  'salomao.silva@fundacaobutantan.org.br',
  'rosangela.rodrigues@fundacaobutantan.org.br',
  'patricia.santos@fundacaobutantan.org.br',
  'nicolau.mandia@fundacaobutantan.org.br',
  'nathalia.maragno@fundacaobutantan.org.br',
  'michelle.vieira@fundacaobutantan.org.br',
  'marilia.costa@fundacaobutantan.org.br',
  'marcus.souza@fundacaobutantan.org.br',
  'luini.silva@fundacaobutantan.org.br',
  'luciane.jesus@fundacaobutantan.org.br',
  'luciana.anselmo@fundacaobutantan.org.br',
  'lucas.vicentini@fundacaobutantan.org.br',
  'lucas.dorta@fundacaobutantan.org.br',
  'leticia.schiovan@fundacaobutantan.org.br',
  'leandro.bortolozzo@fundacaobutantan.org.br',
  'julia.lopes@fundacaobutantan.org.br',
  'juarez.silva@fundacaobutantan.org.br',
  'jose.yalves@fundacaobutantan.org.br',
  'joao.pinto@fundacaobutantan.org.br',
  'jessica.marques@fundacaobutantan.org.br',
  'jaqueline.silviano@fundacaobutantan.org.br',
  'jamily.gama@fundacaobutantan.org.br',
  'henrique.santos@fundacaobutantan.org.br',
  'hebert.silva@fundacaobutantan.org.br',
  'geovana.nascimento@fundacaobutantan.org.br',
  'gabrielle.lopes@fundacaobutantan.org.br',
  'gabriela.maia@fundacaobutantan.org.br',
  'francis.santos@fundacaobutantan.org.br',
  'fabio.loliveira@fundacaobutantan.org.br',
  'edson.neto@fundacaobutantan.org.br',
  'e.assis@terceiros.butantan.org.br',
  'denise.carpinteiro@fundacaobutantan.org.br',
  'clayton.silva@fundacaobutantan.org.br',
  'cintia.melo@fundacaobutantan.org.br',
  'caio.luiz@fundacaobutantan.org.br',
  'andreza.campos@fundacaobutantan.org.br',
  'andreia.lsouza@fundacaobutantan.org.br',
  'ana.oliveira@fundacaobutantan.org.br',
  'ana.msilva@fundacaobutantan.org.br',
  'a.santana@fundacaobutantan.org.br',
];

// Função para verificar se o usuário tem acesso
export function isAuthorizedUser(email) {
  if (!email) return false;
  
  const normalizedEmail = email.toLowerCase().trim();
  return AUTHORIZED_EMAILS.map(e => e.toLowerCase()).includes(normalizedEmail);
}

// Função para verificar se é domínio Butantan
export function isButantanEmail(email) {
  if (!email) return false;
  const lowerEmail = email.toLowerCase();
  return lowerEmail.endsWith('@fundacaobutantan.org.br') || 
         lowerEmail.endsWith('@terceiros.butantan.org.br');
}
