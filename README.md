# Emotion Mirror

## Resumo
Emotion Mirror é um sistema interativo que deteta expressões faciais em tempo real através da webcam e responde ao estado emocional do utilizador.

O sistema cria um ciclo de feedback entre o utilizador e a máquina, onde as emoções são analisadas continuamente e refletidas através de diferentes outputs.

## Funcionalidades
- Deteção de expressões faciais em tempo real
- Classificação de emoções
- Rastreamento facial com MediaPipe
- Análise emocional com DeepFace
- Interface adaptativa:
  - Música ajustada à emoção
  - Cores dinâmicas
  - Mensagens personalizadas
  - Gráficos de apoio à análise emocional

## Tecnologias
### Frontend
- React
- Vite
- JavaScript
- CSS
- MediaPipe Face Landmarker
- React Webcam

### Backend
- Python
- FastAPI
- OpenCV
- NumPy
- DeepFace
- Uvicorn

## Arquitetura do sistema

Pipeline geral:

```text
Webcam
   ↓
MediaPipe Face Landmarker
   ↓
Extração / deteção do rosto
   ↓
Envio do frame para o backend
   ↓
DeepFace classifica a emoção
   ↓
Processamento emocional
   ↓
Interface adaptativa: cor, música, texto e gráficos
```

## Instruções de como correr o projeto:

Clonar o repositório:
```text
git clone <link-do-repositorio>
cd EmotionMirror
```

Iniciar o backend:
```text
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Abrir um novo terminal e iniciar o frontend:
```text
cd frontend
npm install
npm run dev
```

Abrir o navegador em:
http://localhost:5173

Permitir o acesso à webcam quando solicitado. O sistema iniciará automaticamente a deteção e análise emocional em tempo real.



## Equipa
Ana Carolina Machado nº 31424
Diana Matos nº 31399
