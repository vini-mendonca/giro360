
function decode(value = '') {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

function getTag(xml, tag) {
  const match = xml.match(
    new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i')
  );
  return match ? decode(match[1]).trim() : '';
}

function parseFeed(xml) {
  const items = [...xml.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)];

  return items.map((match) => {
    const item = match[2];

    const linkTag = item.match(/<link\b([^>]*)\/?>/i);
    const linkHref = linkTag?.[1]?.match(/href=["']([^"']+)["']/i)?.[1];

    const image =
      getTag(item, 'media:content') ||
      getTag(item, 'media:thumbnail');

    return {
      title: getTag(item, 'title'),
      summary: getTag(item, 'description') ||
               getTag(item, 'summary'),
      content: getTag(item, 'content:encoded') ||
               getTag(item, 'content'),
      url: getTag(item, 'link') || linkHref || '',
      published_at: getTag(item, 'pubDate') ||
                    getTag(item, 'published') ||
                    getTag(item, 'updated'),
      image_url: image
    };
  }).filter(item => item.title && item.url);
}

export async function onRequestGet({ request, env }) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return Response.json(
      { error: 'Configuração do Supabase ausente.' },
      { status: 500 }
    );
  }

  const headers = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json'
  };

  try {
    const sourcesResponse = await fetch(
      `${env.SUPABASE_URL}/rest/v1/sources?active=eq.true&select=id,name,feed_url,category`,
      { headers }
    );

    if (!sourcesResponse.ok) {
      throw new Error('Não foi possível consultar as fontes.');
    }

    const sources = await sourcesResponse.json();

    let collected = 0;
    let duplicates = 0;
    const errors = [];

    for (const source of sources) {
      try {
        if (!source.feed_url) continue;

        const feedResponse = await fetch(source.feed_url, {
          headers: { 'User-Agent': 'GIRO360 News Reader/1.0' },
          signal: AbortSignal.timeout(15000)
        });

        if (!feedResponse.ok) {
          throw new Error(`RSS respondeu ${feedResponse.status}`);
        }

        const xml = await feedResponse.text();
        const items = parseFeed(xml);

        for (const item of items.slice(0, 15)) {
          const existing = await fetch(
            `${env.SUPABASE_URL}/rest/v1/news?url=eq.${encodeURIComponent(item.url)}&select=id`,
            { headers }
          );

          if (!existing.ok) {
            throw new Error('Erro ao verificar duplicidade.');
          }

          const found = await existing.json();

          if (found.length > 0) {
            duplicates++;
            continue;
          }

          const published = item.published_at
            ? new Date(item.published_at)
            : null;

          const news = {
            title: item.title,
            summary: item.summary,
            content: item.content,
            url: item.url,
            image_url: item.image_url || null,
            source_id: source.id,
            category: source.category || 'Brasil',
            status: 'Aguardando checagem',
            published_at: published && !isNaN(published.getTime())
              ? published.toISOString()
              : null
          };

          const saved = await fetch(
            `${env.SUPABASE_URL}/rest/v1/news`,
            {
              method: 'POST',
              headers: {
                ...headers,
                Prefer: 'return=minimal'
              },
              body: JSON.stringify(news)
            }
          );

          if (!saved.ok) {
            throw new Error('Erro ao salvar notícia.');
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

    return Response.json({
      success: true,
      sources: sources.length,
      collected,
      duplicates,
      errors
    });

  } catch (error) {
    return Response.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
