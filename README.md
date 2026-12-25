# Hamza Tariq — Engineering Portfolio

**Live site: https://hamzatzs.github.io/hamza-portfolio/**
<<<<<<< HEAD
=======

My personal engineering portfolio. I'm an M.Sc. Autonomy Technologies student at FAU Erlangen-Nürnberg with a mechanical engineering background and 1.5+ years in automotive production planning.

**What's on the site**
- **AUTODIDACT**: case study of the self-improving robot learning loop my team built at the Siemens Healthineers Robotics & AI Hackathon 2026 (semi-finalist)
- **Bat-inspired micro UAV**: my final-year project (morphing-wing mechanism, CFD/FEA, MSC Adams, Arduino/Raspberry Pi control)
- Experience, skills, education and a downloadable CV

**Built with:** plain HTML, CSS and JavaScript (no framework, no build step), a three.js robot arm in the hero section, and automatic deployment to GitHub Pages with GitHub Actions.

---

## Developer notes

Everything below is for maintaining the site.

A static personal portfolio (HTML, CSS, vanilla JavaScript). No build step, no frameworks, no backend. It is designed to be hosted free on **GitHub Pages**.
>>>>>>> 5d7399a3e348cfe8bbaee1e1d0667d3fabd8e891

My personal engineering portfolio. I'm an M.Sc. Autonomy Technologies student at FAU Erlangen-Nürnberg with a mechanical engineering background and 1.5+ years in automotive production planning.

**What's on the site**
- **AUTODIDACT**: case study of the self-improving robot learning loop my team built at the Siemens Healthineers Robotics & AI Hackathon 2026 (semi-finalist)
- **Bat-inspired micro UAV**: my final-year project (morphing-wing mechanism, CFD/FEA, MSC Adams, Arduino/Raspberry Pi control)
- **Working models** visitors can try: a robot safety filter, a promotion test, a steerable bat wing, a firefighting robot, a wind turbine, a rope braider and four course projects
- Experience, skills, education and a downloadable CV

**Built with:** plain HTML, CSS and JavaScript (no framework), three.js for the robot cell and the bat wing, and automatic deployment to GitHub Pages with GitHub Actions.

---

## Developer notes

Every push to `main` publishes the site through GitHub Actions. Fonts and the 3D library are stored in the repository, so the pages load nothing from other servers.

## Where things are

| File | What it holds |
|---|---|
| `js/config.js` | GitHub link, hero status line, photos, code links. **Start here.** |
| `index.html` | Home page |
| `projects/index.html` | All projects, with the working models |
| `projects/autodidact.html`, `projects/bat-uav.html` | Case studies |
| `css/style.css` | Theme colours and section lights are at the top |
| `js/lab.js` | 2D models: safety filter, promotion test, firefighting robot, wind turbine, rope braider, beam, clipper, Lucas-Washburn, Newton |
| `src/arm.js`, `src/wing.js` | 3D robot cell and bat wing (source); the site loads the built files in `js/3d/` |
| `js/fx.js` | Pointer effects on tiles and background |
| `js/site.js` | Menu, motion switch, skills filter, photo slots |
| `assets/Hamza_Tariq_CV.pdf` | CV behind every "Download CV" button |

## Preview on your computer

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. Double-clicking `index.html` shows the page, but the 3D scenes need the server.

## Add a photo

1. Put the file in `assets/images/` (about 1600 px wide).
2. Add a line in `js/config.js`, for example `"uav-prototype": "prototype.jpg"`.

Empty slots are invisible to visitors. Add `?slots` to a page address to see where each one sits.

| Page | Slots |
|---|---|
| AUTODIDACT | `autodidact-environment`, `autodidact-mujoco`, `autodidact-architecture`, `autodidact-dashboard`, `autodidact-team` |
| Bat-inspired UAV | `uav-cad`, `uav-mechanism`, `uav-printed-parts`, `uav-cfd`, `uav-adams`, `uav-prototype`, `uav-testing` |
| All projects | `firefighting-cover`, `wind-turbine-cover`, `rope-braiding-cover` |

## Change the colours

In the THEME block of `css/style.css`: `--c-blue`, `--c-cyan`, `--c-violet` and `--c-warn` are the accents, `--glow` is the strength of all section lights, and each section has its own light (`--about-light`, `--projects-light` and so on).

The glow around tiles is `--tile-glow` in section 8 of the same file: 0 is off, 1 is normal, 1.5 is strong.

## Rebuild the 3D scenes (only after editing `src/`)

```bash
npm install three esbuild
rm -rf js/3d
npx esbuild src/arm.js src/wing.js --bundle --splitting --minify --format=esm --target=es2020 --chunk-names=three-[hash] --outdir=js/3d
```

## The equations in the models

- Wind turbine: P = ½ρAv³Cp, Cp = 0.42, cut-in 3.5 m/s, rated 12 m/s, cut-out 25 m/s, tip-speed ratio 7
- Beam: Euler-Bernoulli cantilever with a point load, EI = 525 N m²
- Lucas-Washburn: L² = γ r cos θ t / 2μ, water at a 20° contact angle
- Promotion test: one-sided Fisher's exact test, 5% level
- Rope braider: braid angle = arctan(carrier speed / take-up speed)
- Robot cell: base yaw plus two links, closed-form inverse kinematics

These models explain the ideas. They are not the original project files or results.

three.js is used under the MIT licence (`js/THREE-LICENSE.txt`), the fonts under the SIL Open Font License (`assets/fonts/`).
