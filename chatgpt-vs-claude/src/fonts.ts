import {continueRender, delayRender, staticFile} from 'remotion';

let loaded = false;

export const loadFonts = () => {
  if (loaded || typeof document === 'undefined') return;
  loaded = true;
  const handle = delayRender('Loading Kazakh-capable fonts');
  const faces = [
    new FontFace('ComicKZ', `url(${staticFile('fonts/InterDisplay-Black.otf')})`, {weight: '900', style: 'normal'}),
    new FontFace('ComicKZ', `url(${staticFile('fonts/InterDisplay-BlackItalic.otf')})`, {weight: '900', style: 'italic'}),
    new FontFace('ComicKZ', `url(${staticFile('fonts/InterDisplay-ExtraBold.otf')})`, {weight: '800', style: 'normal'}),
  ];
  Promise.all(faces.map((f) => f.load()))
    .then((fs) => {
      fs.forEach((f) => (document as any).fonts.add(f));
      continueRender(handle);
    })
    .catch((e) => {
      console.error(e);
      continueRender(handle);
    });
};
