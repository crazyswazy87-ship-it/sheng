const inlineComputedStyles = (source: Element, clone: Element) => {
  const computed = window.getComputedStyle(source);
  const target = clone as HTMLElement;

  for (let index = 0; index < computed.length; index += 1) {
    const property = computed.item(index);
    target.style.setProperty(
      property,
      computed.getPropertyValue(property),
      computed.getPropertyPriority(property)
    );
  }

  const sourceChildren = Array.from(source.children);
  const cloneChildren = Array.from(clone.children);

  sourceChildren.forEach((child, index) => {
    const cloneChild = cloneChildren[index];
    if (cloneChild) inlineComputedStyles(child, cloneChild);
  });
};

const elementToPng = async (element: HTMLElement): Promise<Blob> => {
  await document.fonts.ready;

  const clone = element.cloneNode(true) as HTMLElement;
  inlineComputedStyles(element, clone);

  clone.style.width = `${element.offsetWidth}px`;
  clone.style.height = `${element.offsetHeight}px`;
  clone.style.margin = "0";
  clone.style.transform = "none";
  clone.style.position = "static";

  clone.querySelectorAll("img").forEach((image) => {
    image.src = new URL(image.getAttribute("src") || image.src, document.baseURI).href;
  });

  const markup = new XMLSerializer().serializeToString(clone);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg"
      xmlns:xhtml="http://www.w3.org/1999/xhtml"
      width="${element.offsetWidth}" height="${element.offsetHeight}">
      <foreignObject width="100%" height="100%">
        <div xmlns="http://www.w3.org/1999/xhtml">${markup}</div>
      </foreignObject>
    </svg>
  `;

  const svgBlob = new Blob([svg], {
    type: "image/svg+xml;charset=utf-8",
  });
  const objectUrl = URL.createObjectURL(svgBlob);

  try {
    const image = new Image();
    image.decoding = "sync";
    image.src = objectUrl;

    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error("Could not render the Sheng card."));
    });

    const scale = 3;
    const canvas = document.createElement("canvas");
    canvas.width = element.offsetWidth * scale;
    canvas.height = element.offsetHeight * scale;

    const context = canvas.getContext("2d");
    if (!context) throw new Error("PNG export is not supported by this browser.");

    context.scale(scale, scale);
    context.drawImage(image, 0, 0, element.offsetWidth, element.offsetHeight);

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not create the PNG image."));
      }, "image/png");
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
};

export const downloadShengCard = async (
  element: HTMLElement,
  word: string
): Promise<void> => {
  const blob = await elementToPng(element);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `sheng-${word.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
  anchor.click();

  URL.revokeObjectURL(url);
};

export const shareShengCard = async (
  element: HTMLElement,
  word: string,
  shareUrl: string
): Promise<void> => {
  const blob = await elementToPng(element);
  const filename = `sheng-${word.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
  const file = new File([blob], filename, { type: "image/png" });

  if (navigator.canShare?.({ files: [file] }) && navigator.share) {
    await navigator.share({
      title: `${word} — Sheng`,
      text: `Discover the meaning of ${word} on Sheng.`,
      url: shareUrl,
      files: [file],
    });
    return;
  }

  if (navigator.share) {
    await navigator.share({
      title: `${word} — Sheng`,
      text: `Discover the meaning of ${word} on Sheng: ${shareUrl}`,
      url: shareUrl,
    });
    return;
  }

  await navigator.clipboard.writeText(shareUrl);
};
