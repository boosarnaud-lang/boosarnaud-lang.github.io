import { useLang } from '../context/LanguageContext.jsx';

export default function DemoLabel({ 'aria-hidden': ariaHidden }) {
  const { t } = useLang();
  return (
    <span className="demo" aria-hidden={ariaHidden}>
      {t.demo.label}
    </span>
  );
}
