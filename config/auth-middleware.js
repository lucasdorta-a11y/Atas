// Middleware de autenticação para validar usuários autorizados
// Usa após a autenticação do Cloudflare Access

import { isAuthorizedUser } from './authorized-users.js';

/**
 * Middleware para verificar se o usuário autenticado está na lista de autorizados
 * 
 * O Cloudflare Access já garante que é um usuário @fundacaobutantan.org.br ou @terceiros.butantan.org.br
 * Este middleware adiciona uma segunda camada verificando a lista específica
 */
export function checkAuthorization(req, res, next) {
  // O Cloudflare Access injeta o e-mail do usuário em headers
  const userEmail = req.headers['cf-access-authenticated-user-email'];
  
  if (!userEmail) {
    return res.status(401).json({
      error: 'Usuário não autenticado',
      message: 'Acesso negado. Faça login primeiro.'
    });
  }
  
  if (!isAuthorizedUser(userEmail)) {
    console.log(`Acesso negado para: ${userEmail}`);
    return res.status(403).json({
      error: 'Usuário não autorizado',
      message: 'Seu e-mail não está na lista de usuários autorizados. Entre em contato com o administrador do sistema.',
      email: userEmail
    });
  }
  
  // Usuário autorizado, adiciona e-mail ao request para uso posterior
  req.userEmail = userEmail;
  console.log(`Acesso permitido para: ${userEmail}`);
  next();
}

/**
 * Função para uso em Cloudflare Workers/Pages Functions
 */
export async function validateUser(request) {
  const userEmail = request.headers.get('cf-access-authenticated-user-email');
  
  if (!userEmail) {
    return new Response(
      JSON.stringify({
        error: 'Usuário não autenticado',
        message: 'Acesso negado.'
      }),
      { 
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
  
  if (!isAuthorizedUser(userEmail)) {
    console.log(`Acesso negado para: ${userEmail}`);
    return new Response(
      JSON.stringify({
        error: 'Usuário não autorizado',
        message: 'Seu e-mail não está na lista de usuários autorizados.',
        email: userEmail
      }),
      { 
        status: 403,
        headers: { 'Content-Type': 'application/json' }
      }
    );
  }
  
  console.log(`Acesso permitido para: ${userEmail}`);
  return null; // null = autorizado, pode continuar
}
