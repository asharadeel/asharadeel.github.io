// split-text: wraps every character of an element in its own spans so other
// components can animate letters individually.
//
//   <span class="char">                    <- outer: free for one component (e.g. fisheye)
//     <span class="char-inner">x</span>    <- inner: free for another (e.g. explode)
//   </span>
//
// Child elements (like <span class="caret">_</span>) are kept whole and treated
// as a single character. Safe to call more than once on the same element.

export function splitText(el) {
  if (el._chars) return el._chars;

  const label = el.textContent.trim();
  const nodes = Array.from(el.childNodes);
  const chars = [];
  el.textContent = "";

  const add = (content) => {
    const outer = document.createElement("span");
    const inner = document.createElement("span");
    outer.className = "char";
    inner.className = "char-inner";
    outer.setAttribute("aria-hidden", "true");
    outer.style.display = "inline-block";
    inner.style.display = "inline-block";
    inner.append(content);
    outer.append(inner);
    el.append(outer);
    chars.push({ outer, inner });
  };

  nodes.forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      add(node);
    } else if (node.nodeType === Node.TEXT_NODE && node.textContent.trim()) {
      Array.from(node.textContent).forEach((ch) => add(/\s/.test(ch) ? " " : ch));
    }
  });

  if (!el.hasAttribute("aria-label")) el.setAttribute("aria-label", label);
  el._chars = chars;
  return chars;
}
