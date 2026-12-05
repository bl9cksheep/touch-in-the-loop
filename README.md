# Touch in the Loop

Project website for TouchCompass and TouchAtlas, adapted from [Colalab Project Page](https://github.com/buaa-colalab/colalab-project-page).

## Local preview

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/.

## Content

- `index.html`: paper content, authors, results, provisional manuscript citation, and video placement.
- `static/css/touch.css`: project styles and responsive layout.
- `static/js/touch.js`: method tabs, image gallery, figure preview, and exclusive video playback.
- `static/images/`: manuscript figures and video posters.
- `static/videos/`: full supplementary video and nine thematic clips.

The page uses local assets without a build step. Scores are reproduced from the manuscript. Public paper, code, and dataset links should be added when available.

## Deployment

GitHub Pages: deploy `main` from `/ (root)`. Keep `.nojekyll` in the repository root.
