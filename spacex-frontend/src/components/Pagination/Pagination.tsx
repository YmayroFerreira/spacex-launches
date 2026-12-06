import { type FormEvent, useId, useState } from 'react';
import { Link, type To, useNavigate } from 'react-router';
import { parsePageInput } from '../../lib/pagination/pagination';
import styles from './Pagination.module.css';

/** Até este número de páginas, mostramos um link por página; acima, o campo "Página [__] de N". */
export const MAX_NUMBERED_PAGES = 5;

interface PaginationProps {
  /** Página atual (vem da URL). */
  page: number;
  totalPages: number;
  /** Endereço de uma página. O componente não sabe COMO a página vai na URL; quem usa decide. */
  linkTo: (page: number) => To;
  /** Nome da navegação para leitores de tela (há uma por lista). */
  label: string;
}

/**
 * Paginação: « Primeira  ‹ Anterior  [1 2 3] ou [Página __ de N]  Próxima ›  Última »
 *
 * Os controles são LINKS (<a href>), não botões: cada página é um endereço. Dá para
 * abrir em nova aba, copiar o link, e o "voltar" do navegador volta uma página.
 */
export function Pagination({ page, totalPages, linkTo, label }: PaginationProps) {
  if (totalPages <= 1) return null;

  const isFirst = page <= 1;
  const isLast = page >= totalPages;

  return (
    <nav className={styles.pagination} aria-label={label}>
      <PageControl to={linkTo(1)} disabled={isFirst} label="Primeira página" icon="«" text="Primeira" />
      <PageControl to={linkTo(page - 1)} disabled={isFirst} label="Página anterior" icon="‹" text="Anterior" />

      {totalPages <= MAX_NUMBERED_PAGES ? (
        <ol className={styles.numbers}>
          {Array.from({ length: totalPages }, (_, index) => index + 1).map((number) => (
            <li key={number}>
              <Link
                to={linkTo(number)}
                className={styles.number}
                aria-label={`Página ${number}`}
                // aria-current: o leitor de tela anuncia "página atual".
                aria-current={number === page ? 'page' : undefined}
              >
                {number}
              </Link>
            </li>
          ))}
        </ol>
      ) : (
        // key={page}: ao mudar de página, o campo volta a mostrar a página atual.
        <GoToPage key={page} page={page} totalPages={totalPages} linkTo={linkTo} />
      )}

      <PageControl to={linkTo(page + 1)} disabled={isLast} label="Próxima página" icon="›" text="Próxima" iconAfter />
      <PageControl to={linkTo(totalPages)} disabled={isLast} label="Última página" icon="»" text="Última" iconAfter />
    </nav>
  );
}

interface PageControlProps {
  to: To;
  disabled: boolean;
  /** Nome acessível completo ("Primeira página"); o texto visível é mais curto. */
  label: string;
  icon: string;
  text: string;
  iconAfter?: boolean;
}

/**
 * Link de navegação. Desabilitado (ex.: "Anterior" na página 1), vira um texto esmaecido e
 * escondido do leitor de tela (aria-hidden): um controle que não faz nada só atrapalharia,
 * e a página atual já é anunciada pelo número marcado ou pelo campo "Página".
 */
function PageControl({ to, disabled, label, icon, text, iconAfter = false }: PageControlProps) {
  const content = (
    <>
      {!iconAfter && <span aria-hidden="true">{icon}</span>}
      {/* No celular o texto some e fica só a seta; o nome acessível continua no aria-label. */}
      <span className={styles.text}>{text}</span>
      {iconAfter && <span aria-hidden="true">{icon}</span>}
    </>
  );

  if (disabled) {
    return (
      <span className={`${styles.control} ${styles.disabled}`} aria-hidden="true">
        {content}
      </span>
    );
  }

  return (
    <Link to={to} className={styles.control} aria-label={label}>
      {content}
    </Link>
  );
}

/** "Página [__] de N [Ir]": para listas longas, digitar a página é mais rápido que clicar várias vezes. */
function GoToPage({ page, totalPages, linkTo }: Omit<PaginationProps, 'label'>) {
  const navigate = useNavigate();
  const inputId = useId();
  const [value, setValue] = useState(String(page));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = parsePageInput(value, totalPages);
    if (target === null || target === page) {
      // Nada válido para onde ir: volta a mostrar a página atual.
      setValue(String(page));
      return;
    }
    navigate(linkTo(target));
  }

  return (
    // noValidate: a validação é nossa (parsePageInput), igual em todos os navegadores;
    // 999 vai para a última página em vez de o navegador bloquear o envio.
    <form className={styles.goTo} onSubmit={handleSubmit} noValidate>
      <label htmlFor={inputId} className={styles.goToLabel}>
        Página
      </label>
      <input
        id={inputId}
        className={styles.input}
        type="number"
        inputMode="numeric"
        min={1}
        max={totalPages}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <span>de {totalPages}</span>
      <button type="submit">Ir</button>
    </form>
  );
}
