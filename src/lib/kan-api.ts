const KAN_API_BASE = "https://kan.bn/api/v1";

export type KanList = {
  publicId: string;
  name: string;
  index?: number;
};

export type KanLabel = {
  publicId: string;
  name: string;
  colourCode?: string;
};

export type KanMember = {
  publicId: string;
  email?: string;
  status?: string;
  user?: {
    name?: string;
    email?: string;
  };
};

export type KanBoard = {
  publicId: string;
  name: string;
  lists?: KanList[];
  labels?: KanLabel[];
  favorite?: boolean;
  workspace?: {
    members?: KanMember[];
  };
};

export type CreateCardPayload = {
  title: string;
  description: string;
  listPublicId: string;
  labelPublicIds: string[];
  memberPublicIds: string[];
  position: "start" | "end";
  dueDate: string | null;
};

export type CreatedCard = {
  id: number;
  listId: number;
  publicId: string;
};

export type CreatedChecklist = {
  publicId: string;
  name: string;
};

export type CreatedChecklistItem = {
  publicId: string;
  title: string;
  completed?: boolean;
  index?: number;
};

function unwrapTrpcBatch<T>(data: unknown): T {
  if (Array.isArray(data)) {
    const first = data[0] as any;
    return first?.result?.data?.json as T;
  }

  return data as T;
}

export async function createChecklist(
  token: string,
  payload: { cardPublicId: string; name: string },
) {
  const data = await kanFetch<unknown>("/../trpc/checklist.create?batch=1", {
    method: "POST",
    token,
    body: JSON.stringify({
      "0": {
        json: payload,
      },
    }),
  });

  return unwrapTrpcBatch<CreatedChecklist>(data);
}

export async function createChecklistItem(
  token: string,
  payload: { checklistPublicId: string; title: string },
) {
  const data = await kanFetch<unknown>(
    "/../trpc/checklist.createItem?batch=1",
    {
      method: "POST",
      token,
      body: JSON.stringify({
        "0": {
          json: payload,
        },
      }),
    },
  );

  return unwrapTrpcBatch<CreatedChecklistItem>(data);
}

export async function kanFetch<T>(
  path: string,
  options: RequestInit & { token: string },
): Promise<T> {
  const { token, headers, ...rest } = options;

  const response = await fetch(`${KAN_API_BASE}${path}`, {
    ...rest,
    headers: {
      "x-api-key": token,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...headers,
    },
  });

  const text = await response.text();

  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    throw new Error(
      `Kan API error ${response.status}: ${JSON.stringify(data)}`,
    );
  }

  return data as T;
}

export async function getWorkspaceBoards(
  token: string,
  workspacePublicId: string,
) {
  return kanFetch<KanBoard[]>(
    `/workspaces/${workspacePublicId}/boards?type=regular`,
    {
      method: "GET",
      token,
    },
  );
}

export async function createCard(token: string, payload: CreateCardPayload) {
  return kanFetch<CreatedCard>("/cards", {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}
