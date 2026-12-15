
function decode(value = '') {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
}

function getTag(xml, tag) {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const match = xml.match(
    new RegExp(
      `<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}\\s*>`,
      'i'
    )
  );

  return match ? decode(match[1]) : '';
}

function getAttribute(xml, attribute) {
  const escaped = attribute.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const match = xml.match(
    new RegExp(`${escaped}\\s*=\\s*["']([^"']+)["']`, 'i')
  );

  return match ? decode(match[1]) : '';
}

function getImage(item) {
  const media =
    item.match(/<(?:media:content|media:thumbnail)\b[^>]*>/i)?.[0];

  if (media) {
    const url = getAttribute(media, 'url');
    if (url) return url;
  }

  const enclosure = item.match(/<enclosure\b[^>]*>/i)?.[0];

  if (enclosure) {
    const url = getAttribute(enclosure, 'url');
    if (url) return url;
  }

  const image = item.match(/<img\b[^>]*>/i)?.[0];

  if (image) {
    return getAttribute(image, 'src');
  }

  return '';
}

function getLink(item) {
  const atomLink = item.match(/<link\b[^>]*>/i)?.[0];

  if (atomLink) {
    const href = getAttribute(atomLink, 'href');
    if (href) return href;
  }

  return getTag(item, 'link');
}

function parseFeed(xml) {
  const entries = [
    ...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi)
  ];

  return entries.map(match => {
    const item = match[2];

    const title = getTag(item, 'title');

    const summary =
      getTag(item, 'description') ||
      getTag(item, 'summary');

    const content =
      getTag(item, 'content:encoded') ||
      getTag(item, 'content') ||
      summary;

    const published =
      getTag(item, 'pubDate') ||
      getTag(item, 'published') ||
      getTag(item, 'updated');

    return {
      title,
      summary,
      content,
      url: getLink(item),
      published_at: published,
      image_url: getImage(item)
    };
  }).filter(item => item.title && item.url);
}

function jsonResponse(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store'
    }
  });
}

export async function onRequestGet({ request, env }) {
  const supabaseUrl = (
    env.SUPABASE_URL ||
    env.VITE_SUPABASE_URL ||
    ''
  ).replace(/\/+$/, '');

  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return jsonResponse({
      success: false,
      error: 'Configuração do Supabase ausente.',
      supabaseUrlConfigurada: Boolean(supabaseUrl),
      serviceRoleConfigurada: Boolean(serviceKey)
    }, 500);
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json'
  };

  try {
    // 1. Buscar fontes RSS ativas

    const sourcesResponse = await fetch(
      `${supabaseUrl}/rest/v1/sources?active=eq.true&select=id,name,feed_url,category`,
      { headers }
    );

    if (!sourcesResponse.ok) {
      throw new Error(
        `Erro ao consultar fontes: HTTP ${sourcesResponse.status}`
      );
    }

    const sources = await sourcesResponse.json();

    let collected = 0;
    let duplicates = 0;
    let processed = 0;

    const errors = [];

    // 2. Processar cada fonte

    for (const source of sources) {
      try {
        if (!source.feed_url) {
          continue;
        }

        const feedResponse = await fetch(source.feed_url, {
          headers: {
            'User-Agent': 'GIRO360 News Reader/1.0',
            Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml'
          },
          signal: AbortSignal.timeout(15000)
        });

        if (!feedResponse.ok) {
          throw new Error(
            `RSS respondeu HTTP ${feedResponse.status}`
          );
        }

        const xml = await feedResponse.text();

        const items = parseFeed(xml);

        // Limite de 15 notícias por fonte

        for (const item of items.slice(0, 15)) {
          processed++;

          // 3. Verificar duplicidade

          const duplicateUrl = new URL(
            `${supabaseUrl}/rest/v1/news`
          );

          duplicateUrl.searchParams.set('url', `eq.${item.url}`);
          duplicateUrl.searchParams.set('select', 'id');

          const existingResponse = await fetch(
            duplicateUrl.toString(),
            { headers }
          );

          if (!existingResponse.ok) {
            throw new Error(
              `Erro ao verificar duplicidade: HTTP ${existingResponse.status}`
            );
          }

          const existing = await existingResponse.json();

          if (existing.length > 0) {
            duplicates++;
            continue;
          }

          // 4. Validar data

          let publishedAt = null;

          if (item.published_at) {
            const date = new Date(item.published_at);

            if (!isNaN(date.getTime())) {
              publishedAt = date.toISOString();
            }
          }

          // 5. Preparar notícia

          const news = {
            title: item.title.substring(0, 1000),
            summary: item.summary || null,
            content: item.content || null,
            url: item.url,
            image_url: item.image_url || null,
            source_id: source.id,
            category: source.category || 'Brasil',
            status: 'Aguardando checagem',
            published_at: publishedAt
          };

          // 6. Salvar no Supabase

          const savedResponse = await fetch(
            `${supabaseUrl}/rest/v1/news`,
            {
              method: 'POST',
              headers: {
                ...headers,
                Prefer: 'return=minimal'
              },
              body: JSON.stringify(news)
            }
          );

          if (!savedResponse.ok) {
            const detail = await savedResponse.text();

            throw new Error(
              `Erro ao salvar notícia: HTTP ${savedResponse.status} - ${detail}`
            );
          }

          collected++;
        }

      } catch (error) {
        errors.push({
          source: source.name,
          error: error.message
        });
      }
    }

    // 7. Retornar resultado

    return jsonResponse({
      success: true,
      message: 'Coleta RSS finalizada.',
      sources: sources.length,
      processed,
      collected,
      duplicates,
      errors
    });

  } catch (error) {
    return jsonResponse({
      success: false,
      error: error.message
    }, 500);
  }
}
