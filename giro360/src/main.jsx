
import React, { useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity, Bell, Check, ChevronRight, Clapperboard,
  Clock3, FileText, Film, Globe2, LayoutDashboard,
  Loader2, Menu, Mic2, Newspaper, Plus, Search,
  ShieldCheck, Sparkles, Trash2, RefreshCw, X
} from 'lucide-react'
import { supabase } from './lib/supabase'
import './style.css'

const NAV = [
  { name: 'Visão geral', icon: LayoutDashboard },
  { name: 'Notícias', icon: Newspaper },
  { name: 'Roteiros', icon: FileText },
  { name: 'Narrações', icon: Mic2 },
  { name: 'Vídeos', icon: Film },
  { name: 'Aprovações', icon: ShieldCheck }
]

const EMPTY_NEWS = {
  title: '',
  category: 'Brasil',
  summary: '',
  content: '',
  url: ''
}

function App() {
  const [tab, setTab] = useState('Visão geral')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [news, setNews] = useState([])
  const [scripts, setScripts] = useState([])
  const [sources, setSources] = useState([])
  const [videos, setVideos] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [newsForm, setNewsForm] = useState(EMPTY_NEWS)
  const [scriptForm, setScriptForm] = useState({
    title: '',
    body: ''
  })

  const notify = (message) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 4500)
  }

  
async function loadData() {
  setLoading(true);

  try {
    // 1. Carregar notícias independentemente
    const newsResult = await supabase
      .from('news')
      .select('*')
      .order('created_at', { ascending: false });

    if (newsResult.error) {
      throw newsResult.error;
    }

    setNews(newsResult.data || []);

    // 2. Carregar os outros módulos separadamente
    const tables = [
      { name: 'scripts', setter: setScripts },
      { name: 'sources', setter: setSources },
      { name: 'videos', setter: setVideos }
    ];

    const results = await Promise.all(
      tables.map(async table => {
        const result = await supabase
          .from(table.name)
          .select('*')
          .order('created_at', { ascending: false });

        return {
          ...table,
          result
        };
      })
    );

    const failedModules = [];

    results.forEach(({ name, setter, result }) => {
      if (result.error) {
        console.error(
          `Erro ao carregar ${name}:`,
          result.error
        );

        setter([]);
        failedModules.push(name);
      } else {
        setter(result.data || []);
      }
    });

    // 3. Informar o resultado
    if (failedModules.length > 0) {
      notify(
        'Notícias carregadas. Outros módulos aguardam permissões: ' +
        failedModules.join(', ')
      );
    } else {
      notify('Dados do GIRO 360 atualizados!');
    }

  } catch (error) {
    console.error('Erro ao carregar notícias:', error);

    notify(
      'Erro ao carregar notícias: ' + error.message
    );

  } finally {
    setLoading(false);
  }
}


  useEffect(() => {
    loadData()
  }, [])

  const filteredNews = useMemo(() => {
    const term = query.toLowerCase()

    return news.filter(item =>
      `${item.title || ''} ${item.category || ''}`
        .toLowerCase()
        .includes(term)
    )
  }, [news, query])

  async function addNews(event) {
    event.preventDefault()
    if (!newsForm.title.trim()) return

    setSaving(true)

    try {
      const { error } = await supabase.from('news').insert({
        title: newsForm.title,
        category: newsForm.category,
        summary: newsForm.summary,
        content: newsForm.content,
        url: newsForm.url || null,
        status: 'Aguardando checagem'
      })

      if (error) throw error

      setNewsForm(EMPTY_NEWS)
      setShowForm(false)
      notify('Notícia cadastrada com sucesso!')
      await loadData()

    } catch (error) {
      notify('Não foi possível cadastrar: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  async function addScript(event) {
    event.preventDefault()
    if (!scriptForm.title.trim() || !scriptForm.body.trim()) return

    setSaving(true)

    try {
      const { error } = await supabase.from('scripts').insert({
        title: scriptForm.title,
        body: scriptForm.body,
        news_ids: [],
        status: 'Rascunho',
        duration_seconds: 60
      })

      if (error) throw error

      setScriptForm({ title: '', body: '' })
      setShowForm(false)
      notify('Roteiro salvo!')
      await loadData()

    } catch (error) {
      notify('Erro ao salvar roteiro: ' + error.message)
    } finally {
      setSaving(false)
    }
  }

  async function updateStatus(table, id, status) {
    try {
      const { error } = await supabase
        .from(table)
        .update({ status })
        .eq('id', id)

      if (error) throw error

      notify('Status atualizado!')
      await loadData()

    } catch (error) {
      notify('Erro ao atualizar: ' + error.message)
    }
  }

  async function deleteItem(table, id) {
    if (!window.confirm('Tem certeza que deseja excluir este registro?')) return

    try {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', id)

      if (error) throw error

      notify('Registro excluído.')
      await loadData()

    } catch (error) {
      notify('Erro ao excluir: ' + error.message)
    }
  }

  function changeTab(name) {
    setTab(name)
    setShowForm(false)
    setMobileOpen(false)
    setQuery('')
  }

  const pendingNews = news.filter(n =>
    !['Aprovada', 'Rejeitada', 'Publicada'].includes(n.status)
  ).length

  const pendingScripts = scripts.filter(s =>
    !['Aprovado', 'Rejeitado', 'Publicado'].includes(s.status)
  ).length

  return (
    <div className="app-shell">

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <Globe2 size={22} />
          </div>
          <div>
            <b>GIRO <em>360</em></b>
            <small>INFORMAÇÃO SEM ENROLAÇÃO</small>
          </div>
        </div>

        <div className="workspace-label">ESTÚDIO DE NOTÍCIAS</div>

        <nav>
          {NAV.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${tab === name ? 'active' : ''}`}
              onClick={() => changeTab(name)}
            >
              <Icon size={18} />
              <span>{name}</span>
              {name === 'Aprovações' && pendingNews + pendingScripts > 0 && (
                <i className="nav-count">{pendingNews + pendingScripts}</i>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="plan-card">
            <Sparkles size={17} />
            <b>Central de produção</b>
            <p>Seu estúdio para transformar notícias em Shorts.</p>
          </div>

          <div className="profile">
            <div className="avatar">G</div>
            <div>
              <b>GIRO 360</b>
              <small>Administrador</small>
            </div>
            <ChevronRight size={16} />
          </div>
        </div>
      </aside>

      <main className="main-area">

        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <Menu />
          </button>

          <div className="crumb">
            Estúdio <ChevronRight size={14} /> <b>{tab}</b>
          </div>

          <div className="top-actions">
            <span className="live-dot">SUPABASE CONECTADO</span>
            <button
              className="icon-button"
              onClick={loadData}
              title="Atualizar dados"
            >
              <RefreshCw size={18} />
            </button>
            <div className="avatar small">G</div>
          </div>
        </header>

        <div className="content">

          <section className="welcome-row">
            <div>
              <div className="eyebrow">CENTRAL DE OPERAÇÕES</div>
              <h1>
                {tab === 'Visão geral'
                  ? 'GIRO 360 — Painel de produção'
                  : tab}
              </h1>
              <p>Gerencie notícias, roteiros e vídeos em um só lugar.</p>
            </div>

            {['Notícias', 'Roteiros'].includes(tab) && (
              <button
                className="primary-button"
                onClick={() => setShowForm(!showForm)}
              >
                <Plus size={17} />
                Novo {tab === 'Notícias' ? 'notícia' : 'roteiro'}
              </button>
            )}
          </section>

          <section className="stats-grid">
            <Stat
              icon={Newspaper}
              label="Notícias cadastradas"
              value={news.length}
              foot="Registros no banco"
            />
            <Stat
              icon={FileText}
              label="Roteiros"
              value={scripts.length}
              foot="Roteiros salvos"
            />
            <Stat
              icon={Clapperboard}
              label="Vídeos"
              value={videos.length}
              foot="Registros de produção"
            />
            <Stat
              icon={ShieldCheck}
              label="Pendências"
              value={pendingNews + pendingScripts}
              foot="Aguardando revisão"
              accent
            />
          </section>

          {loading ? (
            <div className="panel loading-state">
              <Loader2 className="spin" size={28} />
              <p>Carregando dados do GIRO 360...</p>
            </div>
          ) : (
            <>

              {tab === 'Visão geral' && (
                <>
                  <section className="pipeline-card">
                    <div className="section-heading">
                      <div>
                        <div className="eyebrow">FLUXO DE PRODUÇÃO</div>
                        <h2>Da notícia ao YouTube</h2>
                      </div>
                      <span className="muted-pill">
                        <Activity size={14} /> Central de operações
                      </span>
                    </div>

                    <div className="pipeline">
                      {[
                        [Newspaper, 'Coleta', 'Notícias cadastradas'],
                        [Sparkles, 'Roteiro IA', 'Preparação do texto'],
                        [Mic2, 'Narração', 'Preparação do áudio'],
                        [Film, 'Renderização', 'Produção do vídeo'],
                        [ShieldCheck, 'Aprovação', 'Revisão final']
                      ].map(([Icon, title, desc], i) => (
                        <div className="pipe-step" key={title}>
                          <div className={`pipe-icon ${i === 0 ? 'current' : ''}`}>
                            <Icon size={19} />
                          </div>
                          <b>{title}</b>
                          <small>{desc}</small>
                          {i < 4 && <ChevronRight className="pipe-arrow" size={17} />}
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="lower-grid">
                    <div className="panel">
                      <div className="section-heading">
                        <div>
                          <div className="eyebrow">PAUTAS</div>
                          <h2>Notícias recentes</h2>
                        </div>
                        <button className="text-button" onClick={() => changeTab('Notícias')}>
                          Ver todas <ChevronRight size={15} />
                        </button>
                      </div>

                      {news.slice(0, 5).map(item => (
                        <NewsItem key={item.id} item={item} />
                      ))}

                      {news.length === 0 && <Empty text="Nenhuma notícia cadastrada." />}
                    </div>

                    <div className="panel side-panel">
                      <div className="section-heading">
                        <div>
                          <div className="eyebrow">PRÓXIMAS ETAPAS</div>
                          <h2>Produção</h2>
                        </div>
                      </div>

                      <Todo done title="Identidade visual" desc="GIRO 360 configurado" />
                      <Todo done title="Banco de dados" desc="Estrutura Supabase configurada" />
                      <Todo title="Coleta automática" desc="Integração RSS pendente" />
                      <Todo title="Inteligência artificial" desc="Geração de roteiros pendente" />
                      <Todo title="Narração e vídeo" desc="Integrações pendentes" />
                      <Todo title="YouTube" desc="Publicação pendente" />
                    </div>
                  </section>
                </>
              )}

              {tab === 'Notícias' && (
                <section className="panel">
                  <SectionTitle title="Banco de notícias" count={news.length} />

                  {showForm && (
                    <form className="data-form" onSubmit={addNews}>
                      <h3>Adicionar notícia</h3>

                      <input
                        required
                        placeholder="Título da notícia"
                        value={newsForm.title}
                        onChange={e => setNewsForm({ ...newsForm, title: e.target.value })}
                      />

                      <select
                        value={newsForm.category}
                        onChange={e => setNewsForm({ ...newsForm, category: e.target.value })}
                      >
                        {['Brasil', 'Mundo', 'Política', 'Economia', 'Tecnologia', 'Esportes', 'Entretenimento'].map(c => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>

                      <input
                        placeholder="Resumo"
                        value={newsForm.summary}
                        onChange={e => setNewsForm({ ...newsForm, summary: e.target.value })}
                      />

                      <textarea
                        placeholder="Conteúdo da notícia"
                        value={newsForm.content}
                        onChange={e => setNewsForm({ ...newsForm, content: e.target.value })}
                      />

                      <input
                        placeholder="URL da fonte"
                        type="url"
                        value={newsForm.url}
                        onChange={e => setNewsForm({ ...newsForm, url: e.target.value })}
                      />

                      <div className="form-actions">
                        <button type="button" className="secondary-button" onClick={() => setShowForm(false)}>
                          Cancelar
                        </button>
                        <button className="primary-button" disabled={saving}>
                          {saving ? 'Salvando...' : 'Salvar notícia'}
                        </button>
                      </div>
                    </form>
                  )}

                  <SearchBox query={query} setQuery={setQuery} />

                  {filteredNews.map(item => (
                    <div className="record-row" key={item.id}>
                      <NewsItem item={item} />
                      <div className="record-actions">
                        <Status status={item.status} />
                        <button onClick={() => updateStatus('news', item.id, 'Aprovada')} title="Aprovar">
                          <Check size={17} />
                        </button>
                        <button onClick={() => deleteItem('news', item.id)} title="Excluir">
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </div>
                  ))}

                  {filteredNews.length === 0 && <Empty text="Nenhuma notícia encontrada." />}
                </section>
              )}

              {tab === 'Roteiros' && (
                <section className="panel">
                  <SectionTitle title="Roteiros de notícias" count={scripts.length} />

                  {showForm && (
                    <form className="data-form" onSubmit={addScript}>
                      <h3>Novo roteiro</h3>

                      <input
                        required
                        placeholder="Título do roteiro"
                        value={scriptForm.title}
                        onChange={e => setScriptForm({ ...scriptForm, title: e.target.value })}
                      />

                      <textarea
                        required
                        rows={9}
                        placeholder="Escreva o roteiro completo..."
                        value={scriptForm.body}
                        onChange={e => setScriptForm({ ...scriptForm, body: e.target.value })}
                      />

                      <div className="form-actions">
                        <button type="button" className="secondary-button" onClick={() => setShowForm(false)}>
                          Cancelar
                        </button>
                        <button className="primary-button" disabled={saving}>
                          {saving ? 'Salvando...' : 'Salvar roteiro'}
                        </button>
                      </div>
                    </form>
                  )}

                  {scripts.map(item => (
                    <div className="script-card" key={item.id}>
                      <div className="record-heading">
                        <FileText size={20} />
                        <b>{item.title}</b>
                        <Status status={item.status} />
                      </div>
                      <p className="script-body">{item.body}</p>
                      <div className="record-actions">
                        <button onClick={() => updateStatus('scripts', item.id, 'Aprovado')}>
                          <Check size={16} /> Aprovar
                        </button>
                        <button onClick={() => deleteItem('scripts', item.id)}>
                          <Trash2 size={16} /> Excluir
                        </button>
                      </div>
                    </div>
                  ))}

                  {scripts.length === 0 && <Empty text="Nenhum roteiro criado." />}
                </section>
              )}

              {tab === 'Narrações' && (
                <section className="panel">
                  <SectionTitle title="Central de narrações" count={scripts.length} />
                  <p className="section-description">
                    Textos de roteiros disponíveis para preparação de narração.
                    A conexão com um serviço de voz artificial ainda está pendente.
                  </p>

                  {scripts.map(item => (
                    <div className="script-card" key={item.id}>
                      <div className="record-heading">
                        <Mic2 size={20} />
                        <b>{item.title}</b>
                        <Status status={item.status} />
                      </div>
                      <p className="script-body">{item.body}</p>
                    </div>
                  ))}

                  {scripts.length === 0 && <Empty text="Crie um roteiro antes de preparar uma narração." />}
                </section>
              )}

              {tab === 'Vídeos' && (
                <section className="panel">
                  <SectionTitle title="Vídeos produzidos" count={videos.length} />

                  {videos.map(item => (
                    <div className="record-row" key={item.id}>
                      <div className="record-heading">
                        <Film size={21} />
                        <div>
                          <b>{item.title}</b>
                          <small>{item.youtube_video_id || 'Sem publicação no YouTube'}</small>
                        </div>
                      </div>
                      <Status status={item.status} />
                    </div>
                  ))}

                  {videos.length === 0 && <Empty text="Nenhum vídeo registrado." />}
                </section>
              )}

              {tab === 'Aprovações' && (
                <section className="panel">
                  <SectionTitle title="Central de aprovações" count={pendingNews + pendingScripts} />

                  <h3>Notícias</h3>

                  {news.filter(n => !['Aprovada', 'Rejeitada', 'Publicada'].includes(n.status)).map(item => (
                    <div className="record-row" key={item.id}>
                      <div>
                        <b>{item.title}</b>
                        <small>{item.category}</small>
                      </div>
                      <div className="record-actions">
                        <button onClick={() => updateStatus('news', item.id, 'Aprovada')}>
                          <Check size={16} /> Aprovar
                        </button>
                        <button onClick={() => updateStatus('news', item.id, 'Rejeitada')}>
                          <X size={16} /> Rejeitar
                        </button>
                      </div>
                    </div>
                  ))}

                  <h3>Roteiros</h3>

                  {scripts.filter(s => !['Aprovado', 'Rejeitado', 'Publicado'].includes(s.status)).map(item => (
                    <div className="record-row" key={item.id}>
                      <b>{item.title}</b>
                      <div className="record-actions">
                        <button onClick={() => updateStatus('scripts', item.id, 'Aprovado')}>
                          <Check size={16} /> Aprovar
                        </button>
                        <button onClick={() => updateStatus('scripts', item.id, 'Rejeitado')}>
                          <X size={16} /> Rejeitar
                        </button>
                      </div>
                    </div>
                  ))}

                  {pendingNews + pendingScripts === 0 && (
                    <Empty text="Não há conteúdos aguardando aprovação." />
                  )}
                </section>
              )}

            </>
          )}

          <section className="bottom-banner">
            <div className="banner-icon"><ShieldCheck size={22} /></div>
            <div>
              <b>Publicação sempre sob seu controle</b>
              <p>Revise as notícias e os roteiros antes de avançar para a publicação.</p>
            </div>
            <span className="secure-label">Aprovação obrigatória</span>
          </section>

          <footer>
            GIRO 360 · PAINEL DE PRODUÇÃO
            <span>Versão 0.2.0 · Supabase</span>
          </footer>

        </div>
      </main>

      {notice && (
        <div className="toast" role="status">
          {notice}
          <button onClick={() => setNotice('')}>Fechar</button>
        </div>
      )}
    </div>
  )
}

function Stat({ icon: Icon, label, value, foot, accent }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <div className={`stat-icon ${accent ? 'orange-bg' : ''}`}>
          <Icon size={18} />
        </div>
      </div>
      <strong>{value}</strong>
      <small>{foot}</small>
    </div>
  )
}

function SectionTitle({ title, count }) {
  return (
    <div className="section-heading">
      <div>
        <div className="eyebrow">GIRO 360</div>
        <h2>{title}</h2>
      </div>
      <span className="muted-pill">{count} registros</span>
    </div>
  )
}

function SearchBox({ query, setQuery }) {
  return (
    <div className="searchbox">
      <Search size={16} />
      <input
        value={query}
        onChange={e => setQuery(e.target.value)}
        placeholder="Buscar..."
      />
    </div>
  )
}

function NewsItem({ item }) {
  return (
    <article className="news-item">
      <div className="category-dot orange" />
      <div className="news-copy">
        <span>{item.category || 'Sem categoria'}</span>
        <b>{item.title}</b>
        <small>
          <Clock3 size={12} />
          {item.created_at
            ? new Date(item.created_at).toLocaleString('pt-BR')
            : 'Data não disponível'}
        </small>
      </div>
    </article>
  )
}

function Status({ status }) {
  return <span className="status-tag">{status || 'Sem status'}</span>
}

function Todo({ done, title, desc }) {
  return (
    <div className="todo">
      <div className={`todo-check ${done ? 'done' : ''}`}>
        {done && <Check size={13} />}
      </div>
      <div>
        <b>{title}</b>
        <small>{desc}</small>
      </div>
    </div>
  )
}

function Empty({ text }) {
  return <div className="empty">{text}</div>
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
