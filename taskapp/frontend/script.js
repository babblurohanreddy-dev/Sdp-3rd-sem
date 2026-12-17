
const byId = (id) => document.getElementById(id);
const form = byId("task-form");
const descriptionInput = document.querySelector("textarea#description");

let editing = null;

async function api(path, method = "GET", body) {
    const options = { method };

    if (body !== undefined) {
        options.headers = {
            "Content-Type": "application/json"
        };

        options.body = JSON.stringify(body);
    }

    const response = await fetch(path, options);

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));

        const detail = typeof error.detail === "string"
            ? error.detail
            : response.statusText;

        throw new Error(`${response.status} ${detail}`);
    }

    if (response.status === 204) {
        return null;
    }

    return response.json();
}

function resetForm() {
    editing = null;
    form.reset();
    byId("save").textContent = "Add task";
    byId("cancel").hidden = true;
}

function edit(task) {
    editing = task;
    byId("title").value = task.title;
    descriptionInput.value = task.description ?? "";
    byId("save").textContent = "Save changes";
    byId("cancel").hidden = false;
    byId("title").focus();
}

async function run(action) {
    try {
        byId("message").textContent = "";
        await action();
    } catch (error) {
        byId("message").textContent = error.message;
    }
}

function button(label, action) {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = label;
    element.addEventListener("click", () => run(action));
    return element;
}

function fields(task) {
    return {
        title: task.title,
        description: task.description ?? "",
        completed: task.completed
    };
}

function card(task) {
    const box = document.createElement("article");
    box.className = task.completed ? "card done" : "card";

    const title = document.createElement("h2");
    title.textContent = task.title;

    const detail = document.createElement("p");
    detail.className = "detail";
    detail.textContent = task.description ?? "";

    const actions = document.createElement("div");
    actions.className = "actions";

    const path = `/api/tasks/${task.id}`;

    const editButton = button("Edit", () => {
        edit(task);
    });

    const completeButton = button(
        task.completed ? "Reopen" : "Complete",
        async () => {
            await api(path, "PUT", {
                ...fields(task),
                completed: !task.completed
            });

            if (editing?.id === task.id) {
                resetForm();
            }

            await refresh();
        }
    );

    const deleteButton = button("Delete", async () => {
        if (!window.confirm(`Delete "${task.title}"?`)) {
            return;
        }

        await api(path, "DELETE");

        if (editing?.id === task.id) {
            resetForm();
        }

        await refresh();
    });

    actions.append(
        editButton,
        completeButton,
        deleteButton
    );

    box.append(title, detail, actions);

    return box;
}

async function refresh() {
    const tasks = await api("/api/tasks");

    const completed = tasks.filter(
        task => task.completed
    ).length;

    const pending = tasks.length - completed;

    byId("summary").textContent =
        `${tasks.length} tasks · ${completed} completed · ${pending} pending`;

    byId("tasks").replaceChildren(...tasks.map(card));
}

form.addEventListener("submit", event => {
    event.preventDefault();

    run(async () => {
        const body = {
            title: byId("title").value.trim(),
            description: descriptionInput.value.trim(),
            completed: editing?.completed ?? false
        };

        if (!body.title) {
            throw new Error("Enter a task title.");
        }

        const path = editing
            ? `/api/tasks/${editing.id}`
            : "/api/tasks";

        await api(path, editing ? "PUT" : "POST", body);

        resetForm();
        await refresh();
    });
});

byId("cancel").addEventListener("click", resetForm);

run(refresh);
