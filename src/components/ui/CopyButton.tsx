"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button, type ButtonStyleProps } from "./Button";

/**
 * Кнопка копирования с реальным clipboard-действием и обратной связью.
 * Результат операции объявляется через aria-live у родительского блока.
 */
export function CopyButton({
  value,
  label,
  copiedLabel = "Скопировано",
  size = "sm",
  variant = "ghost",
  className,
  onCopied,
}: {
  value: string;
  label: string;
  copiedLabel?: string;
  size?: ButtonStyleProps["size"];
  variant?: ButtonStyleProps["variant"];
  className?: string;
  /** Вызывается после успешного копирования (для aria-live объявлений). */
  onCopied?: (message: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopied?.(`${label}: скопировано`);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API может быть недоступен (например, без HTTPS) —
      // молча не показываем «Скопировано», пользователь увидит, что не вышло.
      setCopied(false);
    }
  }

  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      onClick={handleCopy}
      aria-label={copied ? copiedLabel : label}
      title={label}
    >
      {copied ? (
        <Check className="h-4 w-4 text-success" aria-hidden="true" />
      ) : (
        <Copy className="h-4 w-4" aria-hidden="true" />
      )}
      <span aria-hidden="true">{copied ? copiedLabel : label}</span>
    </Button>
  );
}
