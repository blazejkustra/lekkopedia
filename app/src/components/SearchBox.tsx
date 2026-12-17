import { useRef, type FormEvent } from "react";

type SearchBoxProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  autoFocus?: boolean;
  placeholder?: string;
  label?: string;
  submitLabel?: string;
};

export function SearchBox({
  value,
  onChange,
  onSubmit,
  autoFocus,
  placeholder = "słowo, które padło, osoba, temat",
  label = "Szukaj w odcinkach",
  submitLabel = "Szukaj",
}: SearchBoxProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    inputRef.current?.blur();
    onSubmit?.(value.trim());
  };
  return (
    <form onSubmit={submit} role="search" className="search-field">
      <input
        ref={inputRef}
        autoFocus={autoFocus}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        enterKeyHint="search"
        autoComplete="off"
      />
      <button type="submit">{submitLabel}</button>
    </form>
  );
}
