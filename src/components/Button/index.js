import styled, { css } from "styled-components";

// TODO: Revise button styling - too round?
export const buttonStyles = css`
  border-bottom: 0.25em solid currentColor;
  color: ${(props) => props.theme.colors.highlight};
  display: inline-block;
  font-weight: 800;
  font-size: 1.2em;
  letter-spacing: 0.025em;
  line-height: 1;
  margin: 0.25em 0;
  padding: 0.125em 0;
  transition: color 0.3s ease;

  &:hover {
    color: ${(props) => props.theme.colors.highlightHover};
  }
`;

const Button = styled.button`
  ${buttonStyles}
  appearance: none;
  border: 0;
  cursor: pointer;
`;

export default Button;
