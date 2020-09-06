import styled, { css } from "styled-components";

// TODO: Revise button styling - too round?
export const buttonStyles = css`
  background: ${(props) => props.theme.colors.highlight};
  border-radius: 2em;
  color: ${(props) => props.theme.colors.background};
  display: inline-block;
  font-weight: 800;
  font-size: 1.2em;
  letter-spacing: 0.025em;
  line-height: 1;
  padding: 0.75em 1.25em;
`;

const Button = styled.button`
  ${buttonStyles}
  appearance: none;
  border: 0;
  cursor: pointer;
`;

export default Button;
