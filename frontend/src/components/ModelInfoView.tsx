import { AlertTriangle, Cpu, Layers, RefreshCw } from 'lucide-react';
import type { ModelInfo } from '../types/studio';

interface ModelInfoViewProps {
  modelInfo: ModelInfo | null;
  onRefresh: () => void;
}

export function ModelInfoView({ modelInfo, onRefresh }: ModelInfoViewProps) {
  if (!modelInfo) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <Cpu className="h-10 w-10 text-slate-400" />
        <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
          Model Metadata Unavailable
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm">
          Connect to the FastAPI backend to inspect the loaded Keras model architecture.
        </p>
        <button
          type="button"
          onClick={onRefresh}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {modelInfo.name}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {modelInfo.architecture} · {modelInfo.framework}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              modelInfo.model_loaded
                ? 'bg-emerald-500/10 text-emerald-500'
                : 'bg-rose-500/10 text-rose-500'
            }`}
          >
            {modelInfo.model_loaded ? 'Loaded & Active' : 'Not Loaded'}
          </span>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Model File', value: modelInfo.model_file },
            { label: 'Color Mode', value: modelInfo.color_mode },
            {
              label: 'Input Shape',
              value: `(${modelInfo.input_shape.slice(1).join(' × ')})`,
            },
            {
              label: 'Total Parameters',
              value: modelInfo.total_params.toLocaleString(),
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] p-4"
            >
              <span className="block text-[11px] font-medium text-slate-400">
                {stat.label}
              </span>
              <span className="mt-1 block text-sm font-mono font-semibold text-slate-900 dark:text-white">
                {stat.value}
              </span>
            </div>
          ))}
        </div>

        {/* Training & Pipeline */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Training Configuration
            </h2>
            <dl className="space-y-2 text-xs">
              {Object.entries(modelInfo.training_details).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 border-b border-slate-100 dark:border-slate-800/70 pb-1.5">
                  <dt className="capitalize text-slate-500 dark:text-slate-400">
                    {k.replace(/_/g, ' ')}
                  </dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200 text-right">
                    {String(v)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Preprocessing & Postprocessing
            </h2>
            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>
                <strong className="text-blue-500">Preprocessing:</strong>{' '}
                {modelInfo.preprocessing}
              </p>
              <p>
                <strong className="text-violet-400">Postprocessing:</strong>{' '}
                {modelInfo.postprocessing}
              </p>
            </div>
          </div>
        </div>

        {/* Known Limitations */}
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-2">
          <div className="flex items-center gap-2 text-amber-500">
            <AlertTriangle className="h-4 w-4" />
            <h2 className="text-sm font-semibold">Known Model Limitations</h2>
          </div>
          <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
            {modelInfo.limitations.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        {/* Layer Architecture Table */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 px-5 py-3.5">
            <Layers className="h-4 w-4 text-blue-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Layer Architecture ({modelInfo.layers.length} Layers)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-[#131b2e] text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Layer</th>
                  <th className="px-4 py-2.5 font-medium">Type</th>
                  <th className="px-4 py-2.5 font-medium">Output Shape</th>
                  <th className="px-4 py-2.5 font-medium">Activation</th>
                  <th className="px-4 py-2.5 font-medium text-right">Params</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {modelInfo.layers.map((layer) => (
                  <tr key={layer.name} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-2.5 font-mono text-slate-800 dark:text-slate-200">
                      {layer.name}
                    </td>
                    <td className="px-4 py-2.5 text-blue-500 font-medium">{layer.type}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-500 dark:text-slate-400">
                      {layer.output_shape ? `(${layer.output_shape.join(', ')})` : '—'}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-500 dark:text-slate-400">
                      {layer.activation || '—'}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-right text-slate-700 dark:text-slate-300">
                      {layer.params.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
