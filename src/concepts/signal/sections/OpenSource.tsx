import type { CSSProperties } from "react";
import { TOOLS } from "../../../data/profile";
import { ArrowIcon } from "../../../shared/icons";
import { Section } from "./Section";

export function OpenSource() {
  return (
    <Section id="open-source" title="Open source">
      <ul className="repos">
        {TOOLS.map((tool, index) => (
          <li className="repo reveal" key={tool.name} style={{ "--i": index } as CSSProperties}>
            <a className="repo-link" href={tool.href} rel="noopener noreferrer" target="_blank">
              <span className="repo-name">
                <span aria-hidden="true" className="repo-prompt">
                  ~/
                </span>
                {tool.name}
              </span>
              <span className="repo-description">{tool.description}</span>
              <ArrowIcon />
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}
