import type { FormEvent } from "react";

type SearchBoxProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  autoFocus?: boolean;
  placeholder?: string;
};

export function SearchBox({ value, onChange, onSubmit, autoFocus, placeholder = "słowo, które padło, osoba, temat" }: SearchBoxProps) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit?.(value.trim());
  };
  return (
    <form onSubmit={submit} role="search" className="prompt">
      <span aria-hidden="true">/</span>
      <input
        autoFocus={autoFocus}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label="Szukaj w odcinkach"
        enterKeyHint="search"
      />
    </form>
  );
}
