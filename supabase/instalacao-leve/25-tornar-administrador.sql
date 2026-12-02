-- Educa Mais · último passo: dar o acesso de administração.
-- A pessoa precisa ANTES se cadastrar no site (já ligado a este projeto) e confirmar o e-mail.
-- Troque o e-mail e o nome e rode. Ninguém consegue se tornar administrador pelo site.
select public.bootstrap_admin('email@exemplo.com', 'Nome');
