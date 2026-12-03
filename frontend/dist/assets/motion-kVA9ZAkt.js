import{r as P,a}from"./vendor-D7t2XsPo.js";var l={exports:{}},u={};/**
 * @license React
 * react-jsx-runtime.production.min.js
 *
 * Copyright (c) Facebook, Inc. and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */var x;function E(){if(x)return u;x=1;var n=P(),o=Symbol.for("react.element"),r=Symbol.for("react.fragment"),f=Object.prototype.hasOwnProperty,v=n.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED.ReactCurrentOwner,y={key:!0,ref:!0,__self:!0,__source:!0};function p(i,e,_){var t,s={},c=null,d=null;_!==void 0&&(c=""+_),e.key!==void 0&&(c=""+e.key),e.ref!==void 0&&(d=e.ref);for(t in e)f.call(e,t)&&!y.hasOwnProperty(t)&&(s[t]=e[t]);if(i&&i.defaultProps)for(t in e=i.defaultProps,e)s[t]===void 0&&(s[t]=e[t]);return{$$typeof:o,type:i,key:c,ref:d,props:s,_owner:v.current}}return u.Fragment=r,u.jsx=p,u.jsxs=p,u}var m;function O(){return m||(m=1,l.exports=E()),l.exports}var S=O();function C(n){const o=a.useRef(null);return o.current===null&&(o.current=n()),o.current}const R=a.createContext({transformPagePoint:n=>n,isStatic:!1,reducedMotion:"never"});try{require("@emotion/is-prop-valid").default}catch{}function j({children:n,isValidProp:o,...r}){r={...a.useContext(R),...r},r.isStatic=C(()=>r.isStatic);const f=a.useMemo(()=>r,[JSON.stringify(r.transition),r.transformPagePoint,r.reducedMotion]);return S.jsx(R.Provider,{value:f,children:n})}export{j as M,S as j};
