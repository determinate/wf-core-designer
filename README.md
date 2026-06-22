# Workflow Core Designer

**Workflow Core Designer** is a visual drag-and-drop editor for building business processes on top of the [.NET WorkflowCore](https://github.com/danielgerlag/workflow-core) engine.

> **Why I built this:**
> I've been using WorkflowCore for a while and always struggled with writing large JSON definitions by hand and debugging running processes from raw logs. There was no convenient visual tool to design workflows and see what's happening at runtime — so I decided to build one myself. While the original author continues developing the amazing backend engine, I'm focusing on this frontend to make our lives easier.
> **Author:** [Determinate]
> **Repository:** [https://github.com/determinate/wf-core-designer]

---

## 🚧 Project Status: Public Alpha & Call for Testing

This project is currently in early Alpha. At this stage, the designer does a great job of letting you build workflows using visual blocks and successfully generates the base `WorkflowCore.DSL` JSON.

However, because WorkflowCore is such a powerful and flexible engine, I haven't been able to test every possible edge case, deep nesting scenario, or complex data mapping.

**This is where I need your help!** I highly encourage the .NET community to take this for a spin. Try recreating your workflows visually, test the exported JSON against your backend engines, and let me know how it goes.

* **Upcoming Feature:** I am currently planning to build a companion JSON validator tool/script to automatically test the generated UI output directly against the native WorkflowCore parser to ensure 100% validity out-of-the-box.*

---

## ✨ Features

* **3 core node types** — `Action` (any custom C# step), `If` (conditional branching), `While` (loop).
* **Drag & Drop canvas** — drag nodes from the sidebar, connect them with edges, build your workflow visually.
* **Export JSON** — generates `WorkflowCore.DSL` JSON with one click.
* **Publish to API** — point the designer to your running backend and push workflow definitions directly via `POST /api/workflows`.
* **Properties panel** — click any node to configure its C# class name, condition expressions, inputs/outputs.

---

## 🚀 Getting Started

### Prerequisites

* Node.js v18 or newer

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

If your .NET backend has custom step classes (e.g., `SendEmailStep`, `CallExternalApiStep`), you can use them in two ways:

### Option 1: Configure at runtime (no code changes)

1. Drag an **Action** node onto the canvas.
2. Click on it to open the Properties panel.
3. In the **Step Type (C# Class)** field, enter the fully qualified .NET class name:
```csharp
MyApp.Steps.SendEmailStep, MyApp

```


4. The exported JSON will include this value in the `StepType` field, and WorkflowCore will resolve it automatically.

### Option 2: Add to the sidebar permanently

1. Open `src/components/Sidebar.tsx`.
2. Find the `NODE_TYPES` array.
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

1. Open the **Dashboard** (`http://localhost:3000/`).
2. Enter your backend URL in the settings field (e.g., `http://localhost:5000`).
3. The app will call `GET /api/workflows` to list existing workflows.
4. In the designer, click **Publish** to send the workflow JSON via `POST /api/workflows`.

### Expected API contract

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/workflows` | Returns a JSON array of workflow definitions |
| `POST` | `/api/workflows` | Accepts a WorkflowCore DSL JSON body, registers the workflow |

---

## 🤝 Contributing & Support

This tool is built for the community, and I would love your help to make it robust! If you want to support the development of this project, you can do so by:

* 🐛 **Opening Issues** when you find a bug or a generated JSON mismatch.
* 🛠 **Submitting Pull Requests** to add new features or fix UI glitches.
* ⭐ **Starring** the repository and sharing it with other .NET developers.
* 📧 **Reaching out via email:** [evrey2696@gmail.com](https://www.google.com/search?q=mailto%3Aevrey2696%40gmail.com)

## 📄 License

MIT — use it, fork it, build on top of it.