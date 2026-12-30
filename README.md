# SportHub, landing page

Site estático (HTML, CSS e JavaScript, sem framework), servido pelo GitHub Pages a partir da `main`.

- Quadras, horários e quantidades de pessoas são exemplos.
- O formulário grava o e-mail na tabela `launch_list` do Supabase do SportHub.
- A chave em `script.js` é a pública (`anon`): com ela dá para entrar na lista, não para ler a lista.
- Visitas, origem (links com `utm_source` e `utm_campaign`), cadastros e erros vão para o PostHog, na Europa. Nada fica guardado no navegador.
- Sem `POSTHOG_CHAVE` em `script.js`, nada é medido.
- Fonte Archivo, licença em `fonts/OFL.txt`.
