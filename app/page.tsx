import ClientApp from './ClientApp';
import catalog from '../src/data/catalog.json';

/* Server-rendered, crawlable outline of the catalogue (visually hidden; the 3D app takes over on the client). */
export default function Page() {
  const cats = (catalog as { categories: { id: string; name: string; services: { n: string; u: string }[] }[] }).categories;
  return (
    <>
      <div className="sr-only">
        <h1>Free for Developers — Neural Network of Free Dev Tools</h1>
        <p>An interactive 3D map of every free developer tier listed on free-for.dev.</p>
        {cats.map((c) => (
          <section key={c.id}>
            <h2>{c.name}</h2>
            <ul>{c.services.slice(0, 15).map((s) => <li key={s.n}><a href={s.u}>{s.n}</a></li>)}</ul>
          </section>
        ))}
      </div>
      <ClientApp />
    </>
  );
}
