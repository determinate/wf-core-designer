# Workflow Core Designer

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React Flow](https://img.shields.io/badge/React%20Flow-12.x-ff4081)
![Next.js](https://img.shields.io/badge/Next.js-16-black)

**Workflow Core Designer** is a visual drag-and-drop editor for building business processes on top of the [.NET WorkflowCore](https://github.com/danielgerlag/workflow-core) engine.

> **Why I built this:**
> I've been using WorkflowCore for a while and always struggled with writing large JSON definitions by hand and debugging running processes from raw logs. There was no convenient visual tool to design workflows and see what's happening at runtime — so I decided to build one myself, with the help of AI. While the original author continues developing the backend engine, I'll keep working on improving this frontend. Hope it helps you too!
>
> **Author:** [Determinate]
> **Repository:** [https://github.com/determinate/wf-core-designer]


---

## ✨ Features

- **Premium dark UI** — clean, modern interface built with React Flow and Next.js
- **3 node types** — `Action` (any custom C# step), `If` (conditional branching), `While` (loop)
- **Drag & Drop canvas** — drag nodes from the sidebar, connect them with edges, build your workflow visually
- **Export JSON** — generates 100% compatible `WorkflowCore.DSL` JSON with one click
- **Publish to API** — point the designer to your running backend and push workflow definitions directly via `POST /api/workflows`
- **Delete nodes** — select a node and hit Delete/Backspace, or use the trash icon
- **Properties panel** — click any node to configure its C# class name, condition expressions, inputs/outputs
- **Live monitoring** — dedicated monitor page overlays `ExecutionPointer` statuses on your workflow diagram in real time

---

## 🚀 Getting Started

### Prerequisites
- Node.js v18 or newer

### Installation
```bash
git clone https://github.com/determinate/wf-core-designer.git
cd wf-core-designer
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

---

## 🔌 Adding Custom Activities

If your .NET backend has custom step classes (e.g. `SendEmailStep`, `CallExternalApiStep`), you can use them in two ways:

### Option 1: Configure at runtime (no code changes)
1. Drag an **Action** node onto the canvas
2. Click on it to open the Properties panel
3. In the **Step Type (C# Class)** field, enter the fully qualified .NET class name:
   ```
   MyApp.Steps.SendEmailStep, MyApp
   ```
4. The exported JSON will include this value in the `StepType` field, and WorkflowCore will resolve it automatically.

### Option 2: Add to the sidebar permanently
1. Open `src/components/Sidebar.tsx`
2. Find the `NODE_TYPES` array
3. Add your custom activity:
   ```tsx
   {
     category: 'Action',
     label: 'Send Email',
     description: 'Sends an email notification',
     icon: Mail,       // import from lucide-react
     color: '#3b82f6',
   },
   ```

---

## 📡 Backend API Integration

The designer can fetch workflow definitions from your backend and publish new ones:

1. Open the **Dashboard** (`http://localhost:3000/`)
2. Enter your backend URL in the settings field (e.g. `http://localhost:5000`)
3. The app will call `GET /api/workflows` to list existing workflows
4. In the designer, click **Publish** to send the workflow JSON via `POST /api/workflows`

### Expected API contract

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/workflows` | Returns a JSON array of workflow definitions |
| `POST` | `/api/workflows` | Accepts a WorkflowCore DSL JSON body, registers the workflow |

---

## 🗂 Project Structure

```
src/
├── app/
│   ├── page.tsx              # Dashboard
│   ├── layout.tsx            # Root layout
│   ├── globals.css           # Global styles
│   ├── designer/[id]/        # Workflow editor page
│   └── monitor/[id]/         # Live process monitor page
├── components/
│   ├── WorkflowCanvas.tsx    # Main canvas with React Flow
│   ├── Sidebar.tsx           # Node library (drag source)
│   ├── CustomNode.tsx        # Visual node component
│   └── PropertiesPanel.tsx   # Right-side properties editor
└── store/
    └── workflowStore.ts      # Zustand state (nodes, edges, export)
```

---

If you want to support the development of this project, you can do so by:
- ⭐ Starring the repository
- 🔗 Sharing it with others
- Write Pull Requests and issues 
- email me evrey2696@gmail.com


## 📄 License

MIT — use it, fork it, build on top of it.
