import {renderScore} from './score'

void renderScore(true).then(({left, right}) => {
  postMessage({left, right}, {transfer: [left.buffer, right.buffer]})
})
