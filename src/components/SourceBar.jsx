import { SOURCES } from '../sources/registry';
import './SourceBar.css';

export default function SourceBar({ activeSource, onSourceChange }) {
  return (
    <nav className="source-bar" role="tablist">
      {SOURCES.map((src) => (
        <button
          key={src.id}
          role="tab"
          className={`source-btn${src.id === activeSource ? ' active' : ''}`}
          onClick={() => onSourceChange(src.id)}
          aria-selected={src.id === activeSource}
        >
          <span className="source-icon">{src.icon}</span>
          {src.name}
        </button>
      ))}
    </nav>
  );
}
