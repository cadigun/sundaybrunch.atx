import { promptTemplate } from '../lib/format'
import type { PromptConfig } from '../types'

export const PromptList = ({ prompts }: { prompts: PromptConfig[] }) => (
  <details
    className={`m-[0_0_18px] [&_ul]:grid [&_ul]:gap-[10px] [&_ul]:pl-[19px] [&_ul]:text-[color:#555] [&_ul]:text-[11px]
      [&_ul]:leading-[1.6] [&_li_small]:block [&_li_small]:mt-[4px] [&_li_small]:text-[color:var(--muted)]
      [&_li_small]:text-[9px] [&_li_small]:font-mono`}
  >
    <summary className="cursor-pointer text-xs font-semibold text-[#333]">
      Topics <span>{prompts.length}</span>
    </summary>
    <ul>
      {prompts.map((prompt, index) => (
        <li key={`${index}-${promptTemplate(prompt)}`}>
          <p>{promptTemplate(prompt)}</p>
          {typeof prompt !== 'string' && prompt.options && (
            <small>
              {Object.entries(prompt.options)
                .map(([key, values]) => `${key}: ${values.join(', ')}`)
                .join(' · ')}
            </small>
          )}
        </li>
      ))}
    </ul>
  </details>
)
