
function decodeXml(value = '') {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    )
    .replace(/&#(\d+);/g, (_, dec) =>
      String.fromCodePoint(parseInt(dec, 10))
    )
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'");
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getTag(xml, tag) {
  const escaped = escapeRegex(tag);

  const regex = new RegExp(
    `<${escaped}\\b[^>]*>([\\s\\S]*?)<\\/${escaped}\\s*>`,
    'i'
  );

  const match = xml.match(regex);

  return match ? decodeXml(match[1]).trim() : '';
}

function getAttribute(xml, attribute) {
  const escaped = escapeRegex(attribute);

  const regex = new RegExp(
    `${escaped}\\s*=\\s*(["'])(.*?)\\1`,
    'i'
  );

  const match = xml.match(regex);

  return match ? decodeXml(match[2]).trim() : '';
}

function getLink(item) {
  const links = [...item.matchAll(/<link\b[^>]*>/gi)];

  for (const match of links) {
    const tag = match[0];
    const href = getAttribute(tag, 'href');
    const rel = getAttribute(tag, 'rel');

    if (href && (!rel || rel === 'alternate')) {
      return href;
    }
  }

  return getTag(item, 'link');
}

function getImage(item) {
  const mediaTags = [
    ...item.matchAll(
      /<(?:media:content|media:thumbnail|enclosure)\b[^>]*>/gi
    )
  ];

  for (const match of mediaTags) {
    const url = getAttribute(match[0], 'url');

    if (url && /^https?:\/\//i.test(url)) {
      return url;
    }
  }

  const imageTags = [
    ...item.matchAll(/<img\b[^>]*>/gi)
  ];

  for (const match of imageTags) {
    const src = getAttribute(match[0], 'src');

    if (src && /^https?:\/\//i.test(src)) {
      return src;
    }
  }

  return '';
}

function parseFeed(xml) {
  const entries = [
    ...xml.matchAll(
      /<(item|entry)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi
    )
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

    const url = getLink(item);

    return {
      title,
      summary,
      content,
      url,
      published_at: published,
      image_url: getImage(item)
    };
  }).filter(item => {
    return (
      item.title &&
      item.url &&
      /^https?:\/\//i.test(item.url)
    );
  });
}

function jsonResponse(data, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store'
    }
  });
}

async function mapLimit(items, limit, callback) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (true) {
      const index = nextIndex++;

      if (index >= items.length) break;

      try {
        results[index] = await callback(items[index]);
      } catch (error) {
        results[index] = {
          success: false,
          error: error.message
        };
      }
    }
  }

  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    () => worker()
  );

  await Promise.all(workers);

  return results;
}

async function collectNews({ env }) {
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
    'Content-Type': 'application/json',
    Accept: 'application/json'
  };

  const errors = [];

  let processed = 0;
  let collected = 0;
  let duplicates = 0;

  try {
    // 1. Buscar fontes ativas

    const sourcesUrl = new URL(
      `${supabaseUrl}/rest/v1/sources`
    );

    sourcesUrl.searchParams.set('active', 'eq.true');
    sourcesUrl.searchParams.set(
      'select',
      'id,name,feed_url,category'
    );

    const sourcesResponse = await fetch(
      sourcesUrl.toString(),
      {
        headers,
        signal: AbortSignal.timeout(15000)
      }
    );

    if (!sourcesResponse.ok) {
      const detail = await sourcesResponse.text();

      throw new Error(
        `Erro ao consultar fontes: HTTP ${sourcesResponse.status} - ${detail.slice(0, 500)}`
      );
    }

    const sources = await sourcesResponse.json();

    // 2. Processar fontes com concorrência limitada

    const results = await mapLimit(
      sources,
      4,
      async source => {
        if (!source.feed_url) {
          return {
            success: false,
            source: source.name,
            error: 'Fonte sem endereço RSS.'
          };
        }

        // 3. Buscar RSS

        const feedResponse = await fetch(
          source.feed_url,
          {
            headers: {
              'User-Agent': 'GIRO360 News Reader/1.0',
              Accept:
                'application/rss+xml, application/atom+xml, application/xml, text/xml'
            },
            signal: AbortSignal.timeout(12000)
          }
        );

        if (!feedResponse.ok) {
          throw new Error(
            `RSS respondeu HTTP ${feedResponse.status}`
          );
        }

        const xml = await feedResponse.text();

        if (xml.length > 3000000) {
          throw new Error('Feed RSS excedeu o limite de tamanho.');
        }

        const items = parseFeed(xml).slice(0, 15);

        if (items.length === 0) {
          return {
            success: true,
            source: source.name,
            processed: 0,
            collected: 0,
            duplicates: 0
          };
        }

        // 4. Preparar notícias

        const newsRows = items.map(item => {
          let publishedAt = null;

          if (item.published_at) {
            const date = new Date(item.published_at);

            if (!isNaN(date.getTime())) {
              publishedAt = date.toISOString();
            }
          }

          return {
            title: item.title.substring(0, 1000),
            summary: item.summary || null,
            content: item.content || null,
            url: item.url,
            image_url: item.image_url || null,
            source_id: source.id,
            category: source.category || 'Brasil',
            status: 'pending',
            published_at: publishedAt
          };
        });

        // 5. Inserção em lote.
        // Duplicidades são ignoradas pelo índice UNIQUE de url.

        const insertUrl = new URL(
          `${supabaseUrl}/rest/v1/news`
        );

        insertUrl.searchParams.set(
          'on_conflict',
          'url'
        );

        insertUrl.searchParams.set('select', 'id');

        const savedResponse = await fetch(
          insertUrl.toString(),
          {
            method: 'POST',
            headers: {
              ...headers,
              Prefer:
                'resolution=ignore-duplicates,return=representation'
            },
            body: JSON.stringify(newsRows),
            signal: AbortSignal.timeout(20000)
          }
        );

        if (!savedResponse.ok) {
          const detail = await savedResponse.text();

          throw new Error(
            `Erro ao salvar: HTTP ${savedResponse.status} - ${detail.slice(0, 1000)}`
          );
        }

        const savedRows = await savedResponse.json();

        const savedCount = Array.isArray(savedRows)
          ? savedRows.length
          : 0;

        return {
          success: true,
          source: source.name,
          processed: newsRows.length,
          collected: savedCount,
          duplicates: newsRows.length - savedCount
        };
      }
    );

    // 6. Consolidar resultados

    for (let i = 0; i < results.length; i++) {
      const result = results[i];

      if (!result || !result.success) {
        errors.push({
          source: sources[i]?.name || 'Fonte desconhecida',
          error: result?.error || 'Erro desconhecido'
        });

        continue;
      }

      processed += result.processed || 0;
      collected += result.collected || 0;
      duplicates += result.duplicates || 0;
    }

    // 7. Resposta final

    return jsonResponse({
      success: true,
      message: 'Coleta RSS finalizada.',
      sources: sources.length,
      processed,
      collected,
      duplicates,
      failedSources: errors.length,
      errors
    });

  } catch (error) {
    return jsonResponse({
      success: false,
      error: error.message,
      processed,
      collected,
      duplicates,
      errors
    }, 500);
  }
}

export async function onRequestGet(context) {
  return collectNews(context);
}

export async function onRequestPost(context) {
  return collectNews(context);
}
