/**
 * Turns a byte stream into newline-delimited lines.
 *
 * Two things that are easy to get wrong:
 * - a line can straddle two chunks, so keep a carry buffer;
 * - a UTF-8 character can be split across chunks, so decode with StringDecoder.
 */
import { Transform } from "node:stream";
import { StringDecoder } from "node:string_decoder";

export class LineStream extends Transform {
  #decoder = new StringDecoder("utf8");
  #carry = "";
  #maxLineLength;

  constructor({ maxLineLength = 1024 * 1024 } = {}) {
    super({ readableObjectMode: true });
    this.#maxLineLength = maxLineLength;
  }

  _transform(chunk, _encoding, callback) {
    this.#carry += this.#decoder.write(chunk);

    let newline = this.#carry.indexOf("\n");
    while (newline !== -1) {
      let line = this.#carry.slice(0, newline);
      this.#carry = this.#carry.slice(newline + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (line.length > this.#maxLineLength) {
        const error = new Error(`line exceeds ${this.#maxLineLength} characters`);
        error.code = "LINE_TOO_LONG";
        callback(error);
        return;
      }
      this.push(line);
      newline = this.#carry.indexOf("\n");
    }

    if (this.#carry.length > this.#maxLineLength) {
      const error = new Error(`line exceeds ${this.#maxLineLength} characters`);
      error.code = "LINE_TOO_LONG";
      callback(error);
      return;
    }

    callback();
  }

  _flush(callback) {
    this.#carry += this.#decoder.end();
    if (this.#carry.endsWith("\r")) this.#carry = this.#carry.slice(0, -1);
    if (this.#carry.length > this.#maxLineLength) {
      const error = new Error(`line exceeds ${this.#maxLineLength} characters`);
      error.code = "LINE_TOO_LONG";
      callback(error);
      return;
    }
    if (this.#carry.length > 0) this.push(this.#carry);
    this.#carry = "";
    callback();
  }
}
