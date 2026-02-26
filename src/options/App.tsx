import { useEffect, useState } from "react";
import type { HandleMapping } from "../types";

const MAPPINGS_KEY = "polymarket_handle_mappings";

export default function App() {
  const [mappings, setMappings] = useState<HandleMapping[]>([]);
  const [builders, setBuilders] = useState<string[]>([]);
  const [handle, setHandle] = useState("");
  const [builder, setBuilder] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  // Load mappings + builder names on mount
  useEffect(() => {
    chrome.storage.local.get(MAPPINGS_KEY).then((r) => {
      setMappings(r[MAPPINGS_KEY] || []);
      setLoading(false);
    });
    chrome.runtime.sendMessage({ type: "GET_ALL_BUILDERS" }).then((r) => {
      if (r?.data?.length) {
        setBuilders(r.data);
        setBuilder(r.data[0]);
      }
    });
  }, []);

  const flash = (msg: string) => {
    setStatus(msg);
    setTimeout(() => setStatus(""), 2000);
  };

  const save = async (updated: HandleMapping[]) => {
    await chrome.storage.local.set({ [MAPPINGS_KEY]: updated });
    setMappings(updated);
    flash("Saved!");
  };

  const add = () => {
    const h = handle.replace("@", "").trim().toLowerCase();
    if (!h || !builder) return;
    if (mappings.some((m) => m.handle === h)) return flash("Handle already mapped");
    save([...mappings, { handle: h, builderName: builder }]);
    setHandle("");
  };

  const remove = (h: string) => save(mappings.filter((m) => m.handle !== h));

  const refresh = () => {
    flash("Refreshing…");
    chrome.runtime.sendMessage({ type: "REFRESH_LEADERBOARD" }).then((r) => {
      if (r?.success) {
        chrome.runtime.sendMessage({ type: "GET_ALL_BUILDERS" }).then((res) => {
          if (res?.data) {
            setBuilders(res.data);
            if (!builder && res.data.length) setBuilder(res.data[0]);
          }
        });
        flash("Data refreshed!");
      } else {
        flash("Refresh failed");
      }
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center text-gray-400">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto py-12 px-4">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            Polymarket Builders
          </h1>
          <p className="text-gray-500 mt-1">
            Map X handles to Polymarket builder projects
          </p>
        </div>

        {/* Add mapping */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">
            Add Mapping
          </h2>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                X Handle
              </label>
              <input
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && add()}
                placeholder="@handle"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex-1">
              <label className="block text-xs font-medium text-gray-500 mb-1">
                Builder Project
              </label>
              {builders.length > 0 ? (
                <select
                  value={builder}
                  onChange={(e) => setBuilder(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
                >
                  {builders.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  value={builder}
                  onChange={(e) => setBuilder(e.target.value)}
                  placeholder="Builder name"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              )}
            </div>

            <div className="flex items-end">
              <button
                onClick={add}
                className="px-5 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                Add
              </button>
            </div>
          </div>
        </div>

        {/* Mappings list */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-6">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
              Mappings ({mappings.length})
            </h2>
            {status && (
              <span className="text-sm text-green-600 font-medium">
                {status}
              </span>
            )}
          </div>

          {mappings.length === 0 ? (
            <div className="px-6 py-12 text-center text-gray-400 text-sm">
              No mappings yet. Add one above.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {mappings.map((m) => (
                <div
                  key={m.handle}
                  className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-mono text-gray-900">
                      @{m.handle}
                    </span>
                    <span className="text-gray-300">&rarr;</span>
                    <span className="text-sm font-medium text-blue-600">
                      {m.builderName}
                    </span>
                  </div>
                  <button
                    onClick={() => remove(m.handle)}
                    className="text-gray-400 hover:text-red-500 text-sm transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Refresh */}
        <div className="text-center">
          <button
            onClick={refresh}
            className="text-sm text-gray-500 hover:text-gray-700 transition-colors"
          >
            Refresh leaderboard data
          </button>
        </div>
      </div>
    </div>
  );
}
