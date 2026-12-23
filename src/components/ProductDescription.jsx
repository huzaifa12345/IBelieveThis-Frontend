import { parseProductDescription } from '../utils/parseProductDescription.js';

/** Render product descriptions with paragraphs, headings, and real lists. */
const ProductDescription = ({ text, className = 'description-text' }) => {
  if (!text) return null;

  const blocks = parseProductDescription(text);

  return (
    <div className={className} style={{ whiteSpace: 'normal' }}>
      {blocks.map((block, i) => {
        if (block.type === 'heading') {
          return (
            <h4 key={`h-${i}`} className="desc-heading">
              {block.text}
            </h4>
          );
        }
        if (block.type === 'list') {
          return (
            <ul key={`ul-${i}`} className="desc-list">
              {block.items.map((item, j) => (
                <li key={j}>{item}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={`p-${i}`} className="desc-para">
            {block.text}
          </p>
        );
      })}
    </div>
  );
};

export default ProductDescription;
