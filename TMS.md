# AgroKairos monorepo — notas para o agente

## Estrutura
- `backend/` — cópia do backend real (FastAPI). Entrada: `backend/main.py` → `main:app` (já NÃO é `src.main:app`).
- `frontend/` — cópia do frontend real (Vite 8 + React 19 + Tailwind 4). Testes em `src/**/*.test.{js,jsx}`.
- Ambos foram importados verbatim de repositórios externos: NÃO reescrever ecrãs, componentes, CSS, traduções nem `data/*.json|csv`. Ajustes de integração ficam em `frontend/src/config/api.js` e `frontend/src/services/*`.

## Correr localmente (shell = cmd no Windows)
- Backend: em `backend/`, `.venv\Scripts\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000`
- Frontend: em `frontend/`, `npm run dev` → http://localhost:5173
- O frontend usa `http://localhost:8000` por omissão (`DEFAULT_API_BASE_URL`); `VITE_API_BASE_URL` sobrepõe.
- Definir `PYTHONIOENCODING=utf-8` antes de correr Python (o backend imprime emojis).

## Validação do backend
- `pytest -q` → 4 falhas esperadas em `tests/test_baseline.py`: precisam de `data/nasa_power_raw_*.json`, excluídos de propósito por serem pesados. Os restantes devem passar.
- Todas as rotas funcionam sem chaves LLM (fallback determinístico + baseline NASA 2000–2024).

## Armadilhas
- `cmd` remove/baralha aspas: para scripts Python ou mensagens de commit, escrever em ficheiro (`%TEMP%`) e usar `python ficheiro.py` / `git commit -F ficheiro`.
- Qualquer comando ou mensagem que contenha o texto `.env` é bloqueado pelo IDE — usar padrões como `*.local` ou reformular.
- Nunca copiar `.env`, `data/IMERG_V07_2000-2024/` nem `data/nasa_power_raw_*.json` para o repo.
