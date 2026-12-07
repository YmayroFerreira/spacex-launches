import { type FormEvent, useId, useState } from 'react';
import { Link, type To, useNavigate } from 'react-router';
import { parsePageInput } from '../../lib/pagination/pagination';
import styles from './Pagination.module.css';

export const MAX_NUMBERED_PAGES = 5;

interface PaginationProps {
  page: number;
  totalPages: number;
  linkTo: (page: number) => To;
  label: string;
}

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
                aria-current={number === page ? 'page' : undefined}
              >
                {number}
              </Link>
            </li>
          ))}
        </ol>
      ) : (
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
  label: string;
  icon: string;
  text: string;
  iconAfter?: boolean;
}

function PageControl({ to, disabled, label, icon, text, iconAfter = false }: PageControlProps) {
  const content = (
    <>
      {!iconAfter && <span aria-hidden="true">{icon}</span>}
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

function GoToPage({ page, totalPages, linkTo }: Omit<PaginationProps, 'label'>) {
  const navigate = useNavigate();
  const inputId = useId();
  const [value, setValue] = useState(String(page));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = parsePageInput(value, totalPages);
    if (target === null || target === page) {
      setValue(String(page));
      return;
    }
    navigate(linkTo(target));
  }

  return (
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
