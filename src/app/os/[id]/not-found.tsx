import Link from "next/link";

export default function OrderNotFound() {
  return (
    <div className="card empty">
      <strong>OS não encontrada</strong>
      <p>Essa ordem não está no banco. Volte para a lista e abra uma OS existente.</p>
      <Link href="/" className="btn btn-primary">
        Ver ordens
      </Link>
    </div>
  );
}
