const FW = '411f183a8592d8285118f613bb4909c5bbd9d3cc';
const APP = FW; // Application and firmware lessons both use the audited OpenVLC-Public main snapshot.

export const codeLessons = [
 {id:'tx-state',level:'APPLICATION',name:'TX application state',path:'application-source/gui_dev_v3/tx_app_state.py',ref:APP,range:'29-41',lang:'python',summary:'This dataclass defines the values used by the transmitter workspace: selected-file metadata, chunk configuration, encoding, modulation, and display state. These fields describe the job; they do not transmit the file by themselves.',lines:[
  ['    settings: AppSettings = field(default_factory=load_settings)','Create settings from the persisted configuration when a state object is made.'],
    ['    filename: str = "No file"','Keep a clear empty state before the user chooses a file.'],
  ['    filetype: str = ""','Store the selected file type separately from its filename.'],
  ['    file_size_bytes: int = 0','Store the selected file size in bytes.'],
  ['    total_chunks: int = 0','Track how many protocol chunks are needed.'],
  ['    chunk_size: int = 256','Set the current default chunk payload size.'],
  ['    encoding: str = "4B5B"','Expose the line-coding choice used by this application state.'],
  ['    modulation: str = "NRZ / OOK"','Describe the optical modulation configuration.'],
  ['    symbol_rate: str = "15,000 sym/s"','Represent the configured symbol rate.'],
  ['    led_pin: int = 5','Record the transmitter GPIO assignment.'],
  ['    tx_power: str = "100 %"','Store the configured TX power label.'],
  ['    pre_emphasis: str = "Disabled"','Store whether pre-emphasis is enabled.'],
  ['    status_text: str = "Offline — no hardware"','Start honestly: a default state does not mean a board is connected.']
 ],concept:'A dataclass field declaration gives the state object a named piece of data and, often, an initial value. These fields are not the transmission itself; UI actions and controller methods consume them.'},
 {id:'serial-start',level:'APPLICATION',name:'Begin a serial transfer',path:'application-source/gui_dev_v3/serial/controllers.py',ref:APP,range:'338-356',lang:'python',summary:'This exact excerpt constructs STREAM_BEGIN, updates the transfer status, clears old firmware state, sends the command, and waits for the TX firmware acknowledgement.',lines:[
  ['        begin = (','Start a parenthesized multi-line command string.'],
  ['            f"STREAM_BEGIN:{tid}:1:{len(data)}:{chunk_size}"','Build the first command segment. The f-string inserts the transfer ID, file length, and chunk size.'],
  ['            f":{file_crc:04X}:1:{name_bytes.hex().upper()}"','Append the file CRC as hexadecimal and the filename bytes as uppercase hex.'],
  ['        )','Finish assembling the command.'],
  ['        tot_c = max(1, (len(data) + chunk_size - 1) // chunk_size)','Compute the number of chunks using integer ceiling division, with at least one chunk.'],
  ['        self.status(','Begin a UI/status update.'],
  ['            "Preparing", path.name,','Set the status label and selected filename.'],
  ['            percent=0, state="active",','Report zero percent and an active transfer state.'],
  ['            file_name=path.name, size=len(data), tid=tid,','Attach filename, byte size, and transfer ID to the status event.'],
  ['            chunk=0, total_chunks=tot_c,','Initialize progress at chunk zero and include the total chunk count.'],
  ['        )','Finish the status call.'],
  ['        self.send_line("STREAM_CLEAR")','Ask the transmitter firmware to clear any previous stream state.'],
  ['','Blank line separates preparation from the handshake.'],
  ['        si = self.line_counter','Remember the current received-line counter before waiting for a new acknowledgement.'],
  ['        if not self.send_line(begin):','Write STREAM_BEGIN to the serial connection; test whether the write succeeded.'],
  ['            return False','Stop immediately if the command could not be sent.'],
  ['        if not self.wait_for_line_containing("TX_STREAM_BEGIN_OK", 5.0, si):','Wait up to five seconds for the expected firmware acknowledgement after the saved line index.'],
  ['            self.status("Send failed", "TX did not acknowledge STREAM_BEGIN", state="error")','Publish a clear failure state if the firmware does not acknowledge.'],
  ['            return False','Do not continue into data transmission after a failed handshake.']
 ],concept:'The host and firmware use a small command protocol over USB serial. This is the control-plane handshake that prepares the physical transmitter; it is not the optical data transmission itself.'},
 {id:'tx-encode',level:'FIRMWARE · TX',name:'Encode one byte as 4B5B',path:'firmware/tx/tx.ino',ref:FW,range:'160-163',lang:'cpp',summary:'This tiny function is a good first example of bit manipulation. It separates a byte into two nibbles and looks up the 5-bit representation of each.',lines:[
  ['void send4b5bEncodedByte(uint8_t value) {','Define a function that receives one unsigned 8-bit value and returns no value.'],
  ['  send4b5bCode(CODE_4B5B[(value >> 4) & 0x0F]);','Shift the high nibble down, mask to four bits, look up its codeword, then send five bits.'],
  ['  send4b5bCode(CODE_4B5B[value & 0x0F]);','Mask the low nibble, look up its codeword, then send five bits.'],
  ['}','End the function.']
 ],concept:'For 0xA5, the high nibble is 0xA and the low nibble is 0x5. In this firmware table they map to 10110 and 01011. The result is ten transmitted bits for one original byte.'},
 {id:'tx-bit',level:'FIRMWARE · TX',name:'Put one bit on the LED driver',path:'firmware/tx/tx.ino',ref:FW,range:'147-150',lang:'cpp',summary:'This is the boundary between a logical bit and a physical GPIO level. The helper applies the configured line polarity, then waits for the symbol boundary.',lines:[
  ['void send4b5bBit(bool bitValue) {','Accept one logical bit as true or false.'],
  ['  digitalWrite(TX_PIN, bitValue ? lineOneLevel() : lineZeroLevel());','Choose the electrical output level for logical one or zero, including active-low configuration.'],
  ['  waitSymbolBoundary();','Hold the symbol for its configured timing interval.'],
  ['}','End the helper.']
 ],concept:'Logical 1 does not universally mean GPIO HIGH. The driver can be active-low. Keeping logical bit meaning separate from electrical pin polarity prevents the encoder from needing to know the transistor circuit details.'},
 {id:'tx-frame',level:'FIRMWARE · TX',name:'Build a protocol frame',path:'firmware/tx/tx.ino',ref:FW,range:'182-201',lang:'cpp',summary:'This is the exact 20-line frame builder. Select each line to see how metadata and payload bytes are placed in the buffer and how the CRC is appended.',lines:[
  ['size_t buildFrame(uint8_t frameType, uint16_t chunkIndex, const uint8_t *payload, uint16_t payloadLen) {','Define a function returning the number of bytes written. It receives frame metadata and a pointer to the payload.'],
  ['  uint16_t chunkCrc = crc16_ccitt(payload, payloadLen);','Calculate a CRC for this payload chunk before assembling the frame.'],
  ['  size_t pos = 0;','Start writing at offset zero in the frame buffer.'],
  ['  frameBuf[pos++] = SOF_BYTE;','Write the start-of-frame marker, then increment pos.'],
  ['  frameBuf[pos++] = VERSION_BYTE;','Write the protocol version.'],
  ['  frameBuf[pos++] = frameType;','Write the frame type, such as notice or data.'],
  ['  putU16(frameBuf, pos, streamTid);','Serialize the transfer ID as a 16-bit field.'],
  ['  putU32(frameBuf, pos, streamTotalSize);','Serialize the complete file size as a 32-bit field.'],
  ['  putU16(frameBuf, pos, streamTotalChunks);','Write how many chunks belong to this transfer.'],
  ['  putU16(frameBuf, pos, chunkIndex);','Write this frame’s chunk index.'],
  ['  putU16(frameBuf, pos, payloadLen);','Write the number of payload bytes carried in this frame.'],
  ['  putU16(frameBuf, pos, streamFileCrc);','Include the CRC expected for the complete original file.'],
  ['  putU16(frameBuf, pos, chunkCrc);','Include the CRC calculated for this individual chunk.'],
  ['  frameBuf[pos++] = streamNameLen;','Write the filename length before the filename bytes.'],
  ['  for (size_t i = 0; i < streamNameLen; i++) frameBuf[pos++] = streamNameBuf[i];','Copy the filename into the frame one byte at a time.'],
  ['  for (size_t i = 0; i < payloadLen; i++) frameBuf[pos++] = payload[i];','Copy the payload bytes after the filename.'],
  ['  uint16_t frameCrc = crc16_ccitt(frameBuf, pos);','Calculate a CRC over all frame bytes written so far.'],
  ['  putU16(frameBuf, pos, frameCrc);','Append the frame CRC after the payload.'],
  ['  return pos;','Return the total number of bytes in the completed frame.'],
  ['}','End the function.']
 ],concept:'The sender and receiver must agree on the exact field order and sizes. Frame CRC protects the assembled frame; chunk CRC protects the payload; file CRC later checks the reconstructed file.'},
 {id:'rx-majority',level:'FIRMWARE · RX',name:'Read a symbol with majority voting',path:'firmware/rx/rx.ino',ref:FW,range:'761-771',lang:'cpp',summary:'Instead of trusting one digital read, this helper can take three readings around the expected symbol centre and choose the majority value.',lines:[
  ['bool sampleRawAt(uint32_t sampleTimeUs) {','Return one recovered raw bit for a target time in microseconds.'],
  ['  if (!useMajoritySampling || symbolUs < 30) { waitUntil(sampleTimeUs); return digitalRead(RX_PIN); }','Use a single read if majority mode is off or the symbol is too short for this sampling pattern.'],
  ['  uint32_t delta = symbolUs / 6;','Place the outer samples one-sixth of a symbol period before and after the centre.'],
  ['  waitUntil(sampleTimeUs - delta);','Wait until the first sample instant.'],
  ['  bool a = digitalRead(RX_PIN);','Read the comparator output.'],
  ['  waitUntil(sampleTimeUs);','Wait for the centre sample.'],
  ['  bool b = digitalRead(RX_PIN);','Read the second sample.'],
  ['  waitUntil(sampleTimeUs + delta);','Wait for the third sample instant.'],
  ['  bool c = digitalRead(RX_PIN);','Read the third sample.'],
  ['  return (a + b + c) >= 2;','Return true when at least two of the three readings are HIGH.'],
  ['}','End the function.']
 ],concept:'At 15 ksymbols/s, one symbol lasts about 66.7 microseconds. The three samples are close together around the centre, where the receiver expects the symbol to be stable.'},
 {id:'rx-decode',level:'FIRMWARE · RX',name:'Decode two codewords into one byte',path:'firmware/rx/rx.ino',ref:FW,range:'840-854',lang:'cpp',summary:'This exact excerpt checks synchronization and frame alignment, reads two 5-bit codewords, rejects invalid values, and combines two nibbles into a byte.',lines:[
  ['bool read4b5bByte(uint8_t &value) {','Return true or false, and write the decoded byte through the reference parameter value.'],
  ['  if (!lineSynced && !acquire4b5bSync()) return false;','If the line is not synchronized, try to acquire sync. Stop if acquisition fails.'],
  ['  if (!frameAligned) return alignToEncodedSof(value);','Before payload decoding, align the stream to the encoded start-of-frame marker.'],
  ['  uint8_t highCode = 0, lowCode = 0;','Create storage for the high-nibble and low-nibble 5-bit codewords.'],
  ['  if (!read5b(highCode) || !read5b(lowCode)) return false;','Read both 5-bit groups. The logical OR short-circuits if the first read fails.'],
  ['  int8_t highNibble = DECODE_4B5B[highCode & 0x1F];','Mask to five bits and use the reverse lookup table to decode the high nibble.'],
  ['  int8_t lowNibble = DECODE_4B5B[lowCode & 0x1F];','Decode the low nibble with the same lookup table.'],
  ['  if (highNibble < 0 || lowNibble < 0) {','A negative lookup result means at least one codeword is invalid.'],
  ['    invalidCodeCount++;','Increment the diagnostic counter for invalid codewords.'],
  ['    resetLineDecoder();','Reset line-decoder state because the stream can no longer be trusted as aligned.'],
  ['    return false;','Report that no valid byte was produced.'],
  ['  }','Close the invalid-codeword condition.'],
  ['  value = (uint8_t)((highNibble << 4) | lowNibble);','Shift the high nibble into the upper four bits and combine it with the low nibble using bitwise OR.'],
  ['  return true;','Report successful decoding of one byte.'],
  ['}','End the function.']
 ],concept:'For the input byte 0xA5, the high nibble 0xA maps to 10110 and the low nibble 0x5 maps to 01011. The receiver reverses those two lookups and combines them.'},
 {id:'rx-crc',level:'FIRMWARE · RX',name:'Validate a complete frame',path:'firmware/rx/rx.ino',ref:FW,range:'907-942',lang:'cpp',summary:'A 36-line excerpt of the receiver validation path. It checks minimum size, frame CRC, metadata, payload boundaries, chunk CRC, and only then accepts the verified chunk.',lines:[
  ['void processCompleteFrame() {','Process a frame after the line decoder has assembled its bytes.'],
  ['  if (framePos < 1 + 19 + 2) { resetLineDecoder(); return; }','Reject a frame too short to contain the minimum fields and trailing CRC.'],
  ['  uint16_t rxFrameCrc = getU16(frameBuf, framePos - 2);','Read the received frame CRC from the final two bytes.'],
  ['  uint16_t calcFrameCrc = crc16_ccitt(frameBuf, framePos - 2);','Recalculate the CRC over all preceding frame bytes.'],
  ['  if (rxFrameCrc != calcFrameCrc) { crcFailCount++; resetLineDecoder(); return; }','Reject the frame and count a CRC failure if the received and calculated values differ.'],
  ['',''],
  ['  uint8_t version = frameBuf[1];','Read the protocol version field.'],
  ['  uint8_t frameType = frameBuf[2];','Read the frame type.'],
  ['  uint16_t tid = getU16(frameBuf, 3);','Decode the transfer ID.'],
  ['  uint32_t totalSize = getU32(frameBuf, 5);','Decode the complete file size.'],
  ['  uint16_t totalChunks = getU16(frameBuf, 9);','Decode the expected number of chunks.'],
  ['  uint16_t chunkIndex = getU16(frameBuf, 11);','Decode this chunk’s index.'],
  ['  uint16_t chunkLen = getU16(frameBuf, 13);','Decode the payload length for this frame.'],
  ['  uint16_t fileCrc = getU16(frameBuf, 15);','Read the expected whole-file CRC carried in the header.'],
  ['  uint16_t rxChunkCrc = getU16(frameBuf, 17);','Read the received chunk CRC.'],
  ['  uint8_t nameLen = frameBuf[19];','Read the filename length.'],
  ['  if (version != VERSION_BYTE || nameLen > MAX_NAME_BYTES || chunkLen > MAX_PAYLOAD_BYTES || chunkIndex >= totalChunks) { resetLineDecoder(); return; }','Reject unsupported versions and metadata outside allowed bounds.'],
  ['  size_t nameStart = 20;','The filename starts immediately after the fixed header.'],
  ['  size_t payloadStart = nameStart + nameLen;','The payload begins after the variable-length filename.'],
  ['  if (payloadStart + chunkLen + 2 != framePos) { resetLineDecoder(); return; }','Check that filename, payload, and trailing CRC exactly match the assembled frame length.'],
  ['  uint16_t calcChunkCrc = crc16_ccitt(frameBuf + payloadStart, chunkLen);','Calculate a CRC over the payload bytes only.'],
  ['  if (rxChunkCrc != calcChunkCrc) { crcFailCount++; resetLineDecoder(); return; }','Reject the chunk if its payload CRC does not match.'],
  ['  crcOkCount++;','Count a frame/chunk that passed the preceding integrity checks.'],
  ['  if (isRecentlyCompletedTransfer(tid, frameType, totalSize, totalChunks, fileCrc, nameLen, frameBuf + nameStart)) {','Detect a duplicate frame belonging to a recently completed transfer.'],
  ['    if (reportChunks) { Serial.print("RX_DUPLICATE_FRAME_SKIP:"); Serial.println(tid); }','Optionally report that the duplicate is being skipped.'],
  ['    resetLineDecoder();','Reset per-frame decoder state.'],
  ['    return;','Do not process a duplicate again.'],
  ['  }','Close the duplicate-transfer condition.'],
  ['  if (frameType == FRAME_TYPE_NOTICE) {','Handle a transfer-notice frame separately from payload data.'],
  ['    Serial.print("RX_TRANSFER_NOTICE:"); Serial.print(tid); Serial.print(":"); Serial.print(totalSize); Serial.print(":"); Serial.print(totalChunks); Serial.print(":"); Serial.print(fileCrc, HEX); Serial.print(":"); printHexBytes(frameBuf + nameStart, nameLen); Serial.println();','Send the transfer metadata to the desktop over serial.'],
  ['    resetLineDecoder();','Reset the frame decoder after processing the notice.'],
  ['    return;','A notice contains metadata, not a data chunk to buffer.'],
  ['  }','Close the notice-frame condition.'],
  ['  bufferVerifiedChunk(tid, frameType, totalSize, totalChunks, chunkIndex, chunkLen, fileCrc, nameLen, frameBuf + nameStart, frameBuf + payloadStart);','Pass verified metadata and payload bytes to the chunk reassembly buffer.'],
  ['  resetLineDecoder();','Reset decoder state so the next frame can be acquired.'],
  ['}','End the function.']
 ],concept:'The validation order matters: first trust the frame boundary and frame CRC, then validate metadata and payload length, then check the chunk CRC. Only verified data reaches bufferVerifiedChunk().'},

];


codeLessons.push(
 {id:'app-launch',level:'APPLICATION',name:'Choose the TX console in the launcher',path:'application-source/gui_dev_v3/app.py',ref:APP,range:'256-262',lang:'python',summary:'The launcher builds the Transmitter Console card and connects its click signal to the main window. This is the first UI event in the TX journey.',lines:[
  ['        tx_card = _ConsoleCard(','Create the transmitter console card shown on the launcher.'],
  ['            \"Transmitter Console\",','Set the card title.'],
  ['            \"Configure payloads, set symbol rates, and stream\\nvisible light data from your TX hardware.\",','Provide the short description shown to the reader.'],
  ['            \"fa5s.broadcast-tower\",','Choose the icon used by the card.'],
  ['            \"Launch TX\",','Set the action label displayed on the card.'],
  ['        )','Finish creating the card.'],
  ['        tx_card.clicked.connect(lambda: self._main_window.launch_mode(\"tx\"))','Connect the card click to the main window method that creates or opens the TX workspace.']
 ],concept:'A GUI signal connects a user action to a function. The click does not start a transmission; it opens the TX console. File selection and Start happen later on the Dashboard.'},
 {id:'console-launch',level:'APPLICATION',name:'Create the TX application workspace',path:'application-source/gui_dev_v3/app.py',ref:APP,range:'321-338',lang:'python',summary:'The main window receives the launcher request, initializes the TX state and shell when needed, then makes the TX workspace visible.',lines:[
  ['    def launch_mode(self, mode: str) -> None:','Define the method that opens either the transmitter or receiver console.'],
  ['        from gui_dev_v3.logger import reinit_logger','Import the logger initializer for the selected application mode.'],
  ['        if mode == \"tx\":','Choose the transmitter branch when the launcher passes the string tx.'],
  ['            if self._tx_shell is None:','Create the TX workspace only the first time it is opened.'],
  ['                reinit_logger(\"tx\")','Switch the application logger to TX context.'],
  ['                self._tx_state = build_default_tx_state()','Create the TX application state object.'],
  ['                self._tx_shell = TXShell(self._tx_state)','Create the TX navigation shell and pass it the state object.'],
  ['                self._stack.addWidget(self._tx_shell)','Add the new TX shell to the stacked main-window pages.'],
  ['            self._stack.setCurrentWidget(self._tx_shell)','Show the TX workspace.'],
  ['            self.setWindowTitle(\"VLC Transmitter\")','Update the window title to identify the active console.'],
  ['        elif mode == \"rx\":','Choose the receiver branch when the launcher passes rx.'],
  ['            if self._rx_shell is None:','Create the RX workspace only when it has not already been initialized.'],
  ['                reinit_logger(\"rx\")','Switch the logger to RX context.'],
  ['                self._rx_state = build_default_state()','Create the RX application state object.'],
  ['                self._rx_shell = RXShell(self._rx_state)','Create the RX navigation shell with its state object.'],
  ['                self._stack.addWidget(self._rx_shell)','Add the RX shell to the main window stack.'],
  ['            self._stack.setCurrentWidget(self._rx_shell)','Show the RX workspace.'],
  ['            self.setWindowTitle(\"VLC Receiver\")','Update the window title to identify the receiver console.']
 ],concept:'The launcher card emits a click signal, launch_mode() chooses a console, and the main window creates a state object plus a navigation shell. None of these steps has started an optical transfer yet.'},
 {id:'tx-select',level:'APPLICATION',name:'Select a file in TX Dashboard',path:'application-source/gui_dev_v3/tx/dashboard.py',ref:APP,range:'719-730',lang:'python',summary:'This is the start of the real dashboard file-selection handler. It opens the file picker, validates the path, and stores the first pieces of file metadata.',lines:[
  ['    def _on_select_file_clicked(self) -> None:','Define the event handler called when the user presses Select File.'],
  ['        from PySide6.QtWidgets import QFileDialog','Import Qt’s native file-dialog widget.'],
  ['        from gui_dev_v3.logger import file_log','Import the application logger used to record the user action.'],
  ['        filepath, _ = QFileDialog.getOpenFileName(self, \"Select File to Transmit\", \"\", \"All Files (*)\")','Open a file picker and return the chosen path. The second returned value is the selected filter and is ignored.'],
  ['        if filepath:','Continue only if the user selected a path rather than cancelling.'],
  ['            from pathlib import Path','Import pathlib for filesystem path handling.'],
  ['            p = Path(filepath)','Wrap the selected string path in a Path object.'],
  ['            if p.exists():','Do not update the UI for a path that no longer exists.'],
  ['                self._state.filename = p.name','Store only the final filename for display.'],
  ['                self._state.filetype = p.suffix.upper()[1:] + \" File\"','Derive a display label from the file extension.'],
  ['                self._state.file_size_bytes = p.stat().st_size','Read the actual file size from filesystem metadata.'],
  ['                self._state.total_chunks = max(1, (self._state.file_size_bytes + self._state.chunk_size - 1) // self._state.chunk_size)','Estimate the number of chunks using ceiling division by the configured chunk size.']
 ],concept:'This handler prepares the UI state. It does not send the file. The complete method also calculates an estimated duration, stores the pending path, logs the selection, and refreshes the dashboard.'},
 {id:'tx-start',level:'APPLICATION',name:'Start the selected TX file',path:'application-source/gui_dev_v3/tx/dashboard.py',ref:APP,range:'754-766',lang:'python',summary:'The Start button retrieves the pending path and delegates the job to TXAppState. If no path is pending, it asks the user to select a file first.',lines:[
  ['    def _on_start_clicked(self) -> None:','Define the handler connected to the Dashboard Start button.'],
  ['        from gui_dev_v3.logger import file_log','Import the application event logger.'],
  ['        from pathlib import Path','Import Path so the selected filename can be written to the log.'],
  ['        filepath = getattr(self, \"_pending_filepath\", None)','Read the path saved by the file-selection handler; use None if it has not been set.'],
  ['        if filepath:','Continue directly if a file is already selected.'],
  ['            file_log(\"TX\", \"User Action\", f\"Clicked Start Transmission for {Path(filepath).name}\")','Record the user action and selected filename.'],
  ['            self._state.start_transmission(filepath)','Hand the file path to the application state; the state/backend/controller layers take over.'],
  ['        else:','Handle the case where Start was pressed before selecting a file.'],
  ['            self._on_select_file_clicked()','Open the same file-selection workflow instead of attempting to send an empty path.'],
  ['            filepath = getattr(self, \"_pending_filepath\", None)','Read the path again after the file dialog returns.'],
  ['            if filepath:','Only start if the user actually selected a file.'],
  ['                file_log(\"TX\", \"User Action\", f\"Clicked Start Transmission for {Path(filepath).name}\")','Record the confirmed Start action.'],
  ['                self._state.start_transmission(filepath)','Delegate to TXAppState, which selects the physical backend in the physical prototype path.']
 ],concept:'The button handler does not contain the serial protocol. It hands the selected path to TXAppState. This separation keeps the GUI event handler small and moves hardware work into the backend/controller.'},
 {id:'rx-app',level:'APPLICATION',name:'Receive and save the completed RX file',path:'application-source/gui_dev_v3/rx/backends/physical.py',ref:APP,range:'356-383',lang:'python',summary:'The RX physical backend receives a completed RX_FILE_HEX line, extracts the transfer metadata and file bytes, verifies CRC-16, and prepares to save the reconstructed file.',lines:[
  ['    def _handle_file_hex(self, line: str) -> None:','Define the handler for the completed-file serial record from RX firmware.'],
  ['        \"\"\"Decode and save a completed file from RX_FILE_HEX line.','The docstring explains that this method decodes the completed file and saves it.'],
  ['','This blank line separates the summary from the wire-format description.'],
  ['        Format: RX_FILE_HEX:<tid>:<frame_type>:<total_size>:<total_chunks>:<crc_hex>:<name_hex>:<data_hex>','The serial record contains transfer metadata, filename bytes, and the complete file bytes.'],
  ['        \"\"\"','End the docstring.'],
  ['        now = time.strftime(\"%H:%M:%S\")','Capture a timestamp for the RX activity log.'],
  ['        try:','Start guarded parsing so malformed serial data does not crash the reader thread.'],
  ['            parts = line.split(\":\")','Split the record into colon-separated fields.'],
  ['            if len(parts) < 8:','Reject a record that does not contain all eight expected fields.'],
  ['                self._log_queue.append({\"time\": now, \"event\": \"RX File\", \"details\": \"Malformed RX_FILE_HEX (too few fields)\"})','Add a diagnostic event for the malformed record.'],
  ['                return','Stop processing the invalid line.'],
  ['','Separate the malformed-record guard from the field extraction.'],
  ['            tid = int(parts[1])','Parse the transfer ID.'],
  ['            total_size = int(parts[3])','Parse the expected total file size.'],
  ['            crc_expected_hex = parts[5]','Read the expected whole-file CRC from the record.'],
  ['            name_hex = parts[6]','Read the filename encoded as hexadecimal bytes.'],
  ['            data_hex = parts[7]','Read the reconstructed file bytes encoded as hexadecimal.'],
  ['','Separate the raw fields from the decoding step.'],
  ['            filename = bytes.fromhex(name_hex).decode(\"utf-8\", errors=\"replace\") if name_hex else f\"rx_{tid}.bin\"','Decode the filename, with a fallback name if no name was supplied.'],
  ['            file_bytes = bytes.fromhex(data_hex)','Convert the hex payload back into the original byte sequence.'],
  ['','Separate decoding from integrity validation.'],
  ['            # Verify CRC16-CCITT','The desktop backend independently verifies the reconstructed bytes.'],
  ['            calc_crc = crc16_ccitt(file_bytes)','Calculate CRC-16/CCITT over the received file bytes.'],
  ['            expected_crc = int(crc_expected_hex, 16)','Convert the expected CRC text into an integer.'],
  ['            crc_ok = (calc_crc == expected_crc)','Compare the calculated CRC with the expected value.'],
  ['','Separate the integrity result from persistence.'],
  ['            # Save to disk','The backend is ready to persist the completed file.'],
  ['            self._save_dir.mkdir(parents=True, exist_ok=True)','Create the capture directory if it does not already exist.']
 ],concept:'The RX ESP32 has already reconstructed the file and checked its whole-file CRC before emitting RX_FILE_HEX. The desktop backend decodes that line, performs another CRC check, and saves the bytes for the user.'},
 {id:'rx-ber',level:'APPLICATION',name:'Compare the received file with a reference',path:'application-source/gui_dev_v3/rx/ber_analyzer_page.py',ref:APP,range:'129-140',lang:'python',summary:'This is the actual Method 2 comparison point. The application compares received bytes against the expected reference bytes and displays BER and accuracy results.',lines:[
  ['        # Perform bit comparison if expected_bytes exists','Do not calculate reference-file BER until expected bytes are available.'],
  ['        if expected_bytes:','Only enter the comparison when a reference file or supported generated reference exists.'],
  ['            res = compare_payload_bits(expected_bytes, received_bytes, mismatch_limit=50)','Compare expected and received payload bytes and request a limited mismatch preview.'],
  ['','Separate the comparison from the display updates.'],
  ['            # Update labels','The next values are presented in the BER Analyzer UI.'],
  [`            self.lbl_compared.setText(f\"{res['overlap_bytes']} / {res['expected_bytes']} B\")`,'Show how many bytes overlap, relative to the expected file size.'],
  ['            self.lbl_bit_errors.setText(str(res[\"strict_bit_errors\"]))','Show the strict bit-error count.'],
  [`            self.lbl_ber.setText(f\"{res['overlap_ber'] * 100:.6f} %\")`,'Show BER over the overlapping compared region.'],
  [`            self.lbl_strict_ber.setText(f\"{res['strict_ber'] * 100:.6f} %\")`,'Show strict BER, which also accounts for length differences.'],
  [`            self.lbl_accuracy.setText(f\"{res['bit_accuracy'] * 100:.4f} %\")`,'Show bit accuracy derived from the comparison.'],
  ['','Separate BER results from length reporting.'],
  ['            delta = res[\"length_delta\"]','Read the difference in file length so missing or extra bytes can be reported.']
 ],concept:'CRC and BER answer different questions. CRC checks data against a transmitted checksum. Method 2 BER compares the reconstructed bytes with a separately loaded original reference file.'}
);


codeLessons.push(
 {id:'tx-settings-apply',level:'APPLICATION',name:'Apply TX hardware settings',path:'application-source/gui_dev_v3/tx/settings.py',ref:APP,range:'382-396',lang:'python',summary:'The TX Settings page gathers visible control values and delegates physical hardware configuration to TXAppState. The state and serial controller decide which commands the connected firmware can accept.',lines:[
  ['        if self._state.mode == "physical":','Apply hardware commands only when the TX state is using the physical backend.'],
  ['            # Use the gated helper so DMA_MODE/PREAMBLE/CARRIER are only sent','The helper prevents DMA-only commands from being sent to non-DMA firmware.'],
  ['            # to DMA-capable firmware. Sending them to tx_non_dma.ino causes','The non-DMA firmware does not recognize those optional commands.'],
  ["            # 'TX_ERROR: unknown command' which disrupts the non-DMA blinking.",'An unsupported command can disrupt the transmitter’s normal behavior.'],
  ['            self._state.apply_link_settings_from_ui(','Delegate configuration to the application state.'],
  ['                freq=freq,','Pass the selected symbol frequency.'],
  ['                preamble=preamble,','Pass the selected preamble value; the controller gates whether it can be sent.'],
  ['                gap=gap,','Pass the post-frame idle delay.'],
  ['                fgap=fgap,','Pass the frame gap.'],
  ['                active_low=active_low,','Pass the output-driver polarity.'],
  ['                idle_on=idle_on,','Pass the idle illumination behavior.'],
  ['                intensity=intensity,','Pass the LED idle intensity percentage.'],
  ['                quiet=quiet,','Pass the serial logging preference.'],
  ['                dma_mode=dma_mode,','Pass the DMA preference; the serial controller also checks firmware capability.'],
  ['            )','Finish the state handoff.']
 ],concept:'Settings are persisted by their bindings, then the Apply button hands values to the physical state/backend. The serial controller gates commands according to firmware capability; a visible control is not proof that the connected firmware accepts it.'},
 {id:'rx-settings-apply',level:'APPLICATION',name:'Apply RX firmware settings',path:'application-source/gui_dev_v3/rx/settings.py',ref:APP,range:'382-399',lang:'python',summary:'The RX Settings page converts selected controls into serial commands. The order matters: VREF_SET is deliberately sent last so the ESP32 UART buffer is not overwhelmed while the reference circuit settles.',lines:[
  ['        self._state.send_firmware_command(f"FREQ={freq}\\n")','Send the requested symbol frequency.'],
  ['        self._state.send_firmware_command(f"PREAMBLE={preamble}\\n")','Send the preamble setting; the pinned RX firmware parser currently does not handle this command.'],
  ['        self._state.send_firmware_command(f"PHASE={phase}\\n")','Set the point inside the symbol window where the receiver samples.'],
  ['        self._state.send_firmware_command(f"MAJ={1 if maj else 0}\\n")','Enable or disable majority sampling.'],
  ['        self._state.send_firmware_command(f"REPORT={1 if rep else 0}\\n")','Enable or disable detailed chunk reports.'],
  ['        self._state.send_firmware_command(f"INVERT={1 if inv else 0}\\n")','Send the invert preference; the pinned RX firmware parser currently has no INVERT command branch.'],
  ['        self._state.send_firmware_command(f"VREF_MARGIN={vref_margin}\\n")','Set the target signal-to-threshold margin.'],
  ['        self._state.send_firmware_command(f"VREF_PWM_FS={vref_pwm}\\n")','Set the PWM-to-voltage calibration scale.'],
  ['        self._state.send_firmware_command(f"VREF_SETTLE_MS={vref_settle}\\n")','Set the reference settling interval.'],
  ['        self._state.send_firmware_command("VREF_MODE=AUTO\\n" if vref_auto else "VREF_MODE=MANUAL\\n")','Choose firmware-managed automatic or manual Vref mode.'],
  ['        # VREF_SET must be sent LAST because the firmware blocks/delays to let the RC filter settle.','The code documents a timing constraint in the receiver firmware.'],
  ["        # Sending it earlier causes the ESP32's 64-byte UART buffer to overflow with the remaining commands.",'If sent earlier, the remaining command bytes can overflow the small UART receive buffer.'],
  ['        self._state.send_firmware_command(f"VREF_SET={vref_set}\\n")','Send the manual Vref target last in the command sequence.'],
  ['        ','A blank line separates the setting commands from the optional calibration call.'],
  ['        if vref_auto:','Run calibration only when firmware AUTO mode is selected.'],
  ['            self._state.send_firmware_command("VREF_CAL\\n")','Ask firmware to calibrate Vref from the measured signal.'],
  ['            ','A blank line before the UI confirmation.'],
  ['        self._show_toast("Hardware settings applied to receiver")','Show the user that the command sequence has been sent.']
 ],concept:'The Settings UI saves values, but the Apply handler sends commands. The receiver firmware must have a matching command parser branch for each command; the Academy flags visible controls whose commands are not handled by the pinned firmware.'},
 {id:'rx-signal-sampler',level:'APPLICATION',name:'Sample the receiver signal trend',path:'application-source/gui_dev_v3/rx/signal_page.py',ref:APP,range:'546-570',lang:'python',summary:'A 100 ms Qt timer calls this method. In physical mode it reads the latest SignalState snapshot and appends PVo, Vref and margin to the trend buffers; it does not sample every optical symbol.',lines:[
  ['    def _sample_waveform(self) -> None:','Define the periodic signal-history sampler.'],
  ['        """Append current signal samples to waveform buffer (100 ms interval)."""','The docstring states the application sampling interval.'],
  ['        if self._paused:','Do not add new samples while the user has paused the display.'],
  ['            return','Exit early when paused.'],
  ['        sig = self._state.signal','Read the latest signal snapshot held by RXAppState.'],
  ['        mode = self._state.mode','Check whether the app is using the physical or simulation backend.'],
  ['','Separate the mode check from the simulation path.'],
  ['        if mode == "simulated" and self._state._simulation:','Use generated high-rate samples only in simulation mode.'],
  ['            if self._last_ook_chunk <= 0:','Initialize the simulation sample cursor.'],
  ['                self._last_ook_chunk = self._state._simulation._sample_counter','Remember the current simulation sample count.'],
  ['            new_samples = self._state.get_new_simulation_samples(self._last_ook_chunk)','Fetch only simulation samples added since the last update.'],
  ['            for pvo, vref, margin, bit in new_samples:','Iterate over each generated simulation sample.'],
  ['                self._ook_widget.push_bit(bit)','Push the simulated digital bit into the OOK display.'],
  ['                self._pvo_hist.append(pvo)','Append simulated PVo to the history.'],
  ['                self._vref_hist.append(vref)','Append simulated Vref to the history.'],
  ['                self._margin_hist.append(margin)','Append simulated margin to the history.'],
  ['            if new_samples:','Update the simulation cursor only when new samples arrived.'],
  ['                self._last_ook_chunk = self._state._simulation._sample_counter','Move the cursor to the newest simulation sample.'],
  ['        else:','The physical path uses the latest telemetry snapshot.'],
  ['            pvo = sig.pvo','Read the current PVo value.'],
  ['            vref = sig.vref','Read the current Vref value.'],
  ['            margin = sig.margin','Read the current margin value.'],
  ['            self._ook_widget.set_from_pvo_vref(pvo, vref)','Derive a logic level from the analog threshold relationship for the OOK panel.'],
  ['            self._pvo_hist.append(pvo)','Append the current PVo snapshot to the trend.'],
  ['            self._vref_hist.append(vref)','Append the current Vref snapshot to the trend.']
 ],concept:'The physical path appends the latest telemetry snapshot every 100 ms. That is useful for observing slow changes in signal and threshold margin, but it is not a raw oscilloscope trace of the 15 ksymbol/s waveform.'},
 {id:'rx-quality-estimates',level:'APPLICATION',name:'Calculate estimated signal quality',path:'application-source/gui_dev_v3/rx/signal_page.py',ref:APP,range:'146-170',lang:'python',summary:'These gauges are heuristic percentages derived from margin, PVo and Vref. They are not independent measurements from a noise or jitter sensor.',lines:[
  ['def _quality_from_signal(sig: SignalState) -> dict[str, int]:','Define a helper that converts the signal snapshot into display percentages.'],
  ['    """Derive percentage quality metrics from signal state."""','The function explicitly describes the values as derived metrics.'],
  ['    margin = sig.margin','Read the current signal-to-threshold margin.'],
  ['    vref = sig.vref if sig.vref > 0 else 1.0','Use a safe fallback if Vref is not available.'],
  ['    target = sig.target_margin if sig.target_margin > 0 else 0.365','Use the configured target margin or the 365 mV fallback.'],
  ['','Separate the input normalization from the estimates.'],
  ['    # SNR-like: ratio of vref to margin noise estimate','This is an SNR-like heuristic, not a measured noise floor.'],
  ['    noise_est = max(abs(margin - target) * 0.1, 0.001)','Estimate noise from the deviation between current and target margin.'],
  ['    snr = min(100, int((vref / max(noise_est, 0.001)) * 5))','Convert the ratio into a capped percentage-like score.'],
  ['','Separate stability calculations.'],
  ['    # Signal stability: how close margin is to target','Stability is based on margin deviation.'],
  ['    deviation = abs(margin - target)','Calculate the absolute difference from the target margin.'],
  ['    stability = max(0, min(100, int(100 - (deviation / target) * 100)))','Map that deviation into a 0–100 score.'],
  ['','Separate amplitude estimate.'],
  ['    # Amplitude stability: based on pvo relative to vref','This is another derived ratio, not a dedicated amplitude sensor.'],
  ['    amp_stability = min(100, int((sig.pvo / max(vref, 0.001)) * 80)) if sig.pvo > 0 else 0','Scale PVo relative to Vref into a capped percentage.'],
  ['','Calculate two additional inverse/derived indicators.'],
  ['    # Jitter: inverse of stability','Jitter is inferred from the stability score.'],
  ['    jitter = max(0, min(100, 100 - stability))','Invert the stability score.'],
  ['','Calculate interference estimate.'],
  ['    # Interference: derived from noise','Interference is also inferred from the estimated noise value.'],
  ['    interference = max(0, min(100, int(noise_est * 200)))','Scale the estimated noise into a percentage.'],
  ['','Return the values for the display widgets.'],
  ['    return {','Begin the dictionary of derived display metrics.'],
  ['        "snr": snr,','Add the estimated SNR-like score to the returned metrics.']
 ],concept:'These gauges are useful visual summaries, but they should be labelled estimated/derived. They do not come from separate physical sensors measuring SNR, jitter, or interference.'},
 {id:'rx-vref-stepper',level:'APPLICATION',name:'Run the app-side Vref PWM stepper',path:'application-source/gui_dev_v3/rx/backends/physical.py',ref:APP,range:'818-840',lang:'python',summary:'The receiver backend has a separate app-side PWM calibration helper. It runs only when enabled, in MANUAL firmware Vref mode, and when no receive transfer is active.',lines:[
  ['    def _run_vref_pwm_autocal(self, lq_data: dict) -> None:','Define the app-side PWM auto-calibration routine.'],
  ['        """PWM auto-calibrator: nudge PWM duty ±1 until measured Vref reaches user target.','Describe the purpose: adjust PWM duty toward the configured target.'],
  ['','Separate the summary from the operating rules.'],
  ['        Logic:','Start the documented rules.'],
  ["          - Only runs in MANUAL vref mode and when 'link/vref_pwm_autocal' is enabled.",'This is a separate feature from firmware Vref AUTO mode.'],
  ['          - Reads target from settings, compares to measured VREF from LQ data.','It uses the latest telemetry snapshot and persisted target.'],
  ['          - Steps firmware PWM by ±1 duty count (VREF_PWM=N) every settle_ms.','The app sends a PWM command to firmware rather than calculating the analog voltage itself.'],
  ['          - Locks when |error| < tolerance_mv (default 50mV) — no more commands sent','It stops adjusting once the error is within the tolerance.'],
  ['            until user changes the target in settings and re-applies.','A new target resets convergence.'],
  ['          - Halts during active file transfer (transmission lock).','It avoids changing the receiver threshold while a file is being received.'],
  ['        """','End the docstring.'],
  ['        from gui_dev_v3.settings import SettingsManager','Import the persistent settings manager.'],
  ['        mgr = SettingsManager("rx")','Read the RX settings scope.'],
  ['','Separate setup from the feature gate.'],
  ['        # Feature gate','Check whether the user enabled this app-side feature.'],
  ['        if not mgr.get("link/vref_pwm_autocal", True):','Return when the feature is disabled.'],
  ['            return','Stop the calibration routine.'],
  ["        # Don't run in AUTO vref mode (firmware handles it)",'Firmware AUTO mode has its own calibration logic.'],
  ['        if mgr.get("link/vref_auto", False):','Check the firmware Vref mode setting.'],
  ['            return','Do not run both controllers at once.'],
  ['        # Transmission lock: halt during active file reception','Protect the active optical receive operation.'],
  ['        if self._active_tid is not None:','Check whether a transfer is currently active.'],
  ['            return','Do not move the reference while receiving chunks.']
 ],concept:'There are two distinct calibration controllers: firmware AUTO mode and this Python-side PWM stepper in MANUAL mode. The app-side helper pauses during reception and uses measured LQ Vref to decide whether to send another VREF_PWM command.'},
 {id:'rx-export-fallback',level:'APPLICATION',name:'Choose recorded or synthetic session playback',path:'application-source/gui_dev_v3/rx/export_page.py',ref:APP,range:'584-590',lang:'python',summary:'The Export inspector first tries to load a saved SessionCapture. If none exists, it generates a synthetic capture and marks it as mock so the UI can disclose that provenance.',lines:[
  ['        tid = entry.get("tid", 0)','Read the selected transfer ID from the history row.'],
  ['        capture = load_session_capture(tid)','Try to load a real saved session capture from local storage.'],
  ['        if capture is not None:','Use recorded capture data when it exists.'],
  ['            self.inspector_card.show_capture(capture, entry, is_mock=False)','Display the recorded data without a mock warning.'],
  ['        else:','Handle the case where no capture file was saved.'],
  ['            mock_capture = self._generate_mock_capture(entry)','Generate a synthetic waveform and event sequence for inspection layout.'],
  ['            self.inspector_card.show_capture(mock_capture, entry, is_mock=True)','Pass the mock flag so the inspector displays a provenance warning.']
 ],concept:'A transfer history record and a raw session capture are not the same thing. The inspector can still show a waveform when the capture is missing, but it must identify that waveform as synthetic.'},
 {id:'rx-table-mock',level:'APPLICATION',name:'Generate a Table Builder preview',path:'application-source/gui_dev_v3/rx/table_builder_page.py',ref:APP,range:'550-564',lang:'python',summary:'The table generator builds rows from a deterministic distance sequence and _compute_mock_value(). It does not query live hardware measurements or saved experiment samples.',lines:[
  ['    def _generate_table_data(self, preview: bool = True) -> None:','Define the method used by Preview and Generate.'],
  ['        """Generate mock data matching the experiment pattern from Image 3."""','The docstring explicitly identifies the values as mock data.'],
  ['        keys = self._get_column_keys()','Collect the chosen data fields.'],
  ['        labels = self._get_column_labels()','Collect the visible column labels.'],
  ['        n_rows = self._rows_spin.value()','Read the requested number of rows.'],
  ['','Prepare the generated rows.'],
  ['        # Build realistic mock data','This is generated sample data, not a database query.'],
  ['        rows: list[list[str]] = []','Create an empty list for generated rows.'],
  ['        for i in range(n_rows):','Generate the requested number of rows.'],
  ['            dist = 1.0 + i * 0.5  # 1.0, 1.5, 2.0, ...','Create a synthetic distance sequence.'],
  ['            row: list[str] = []','Start one row.'],
  ['            for key in keys:','Generate a value for each selected column.'],
  ['                val = self._compute_mock_value(key, dist, i, n_rows)','Call the mock-value generator for the current field.'],
  ['                row.append(val)','Append the generated value.'],
  ['            rows.append(row)','Finish the row.']
 ],concept:'Table Builder is currently a reporting-layout tool with generated sample values. Do not cite its preview or generated rows as actual prototype measurements.'}
);


codeLessons.push(
 {id:'tx-chunk-size',level:'APPLICATION',name:'Trace the actual TX chunk size',path:'application-source/gui_dev_v3/serial/controllers.py',ref:APP,range:'145-165',lang:'python',summary:'The controller method defaults chunk_bytes to 256. The physical backend calls send_file(path) without supplying the UI setting, so the current physical send path retains this 256-byte default.',lines:[
  ['    def send_file(self, path: Path, chunk_bytes: int = 256, rounds: int = 1) -> bool:','The function signature defines 256 bytes as the default chunk size.'],
  ['        """Transmit a file via STREAM (non-DMA) or DMA sliding-window protocol.','The method supports both transfer protocol families.'],
  ['','Separate the summary from the DMA selection rules.'],
  ['        DMA mode is selected when:','The following conditions must both be true for DMA.'],
  ['          1. The user setting `link/dma_mode` is True, AND','The user must enable the DMA preference.'],
  ['          2. The firmware is DMA-capable (tx_dma.ino).','The connected firmware must identify itself as DMA-capable.'],
  ['','Separate DMA selection from the non-DMA fallback.'],
  ['        Non-DMA (tx_non_dma.ino) always uses the stop-and-wait STREAM protocol.','The pinned STREAM firmware uses the non-DMA path.'],
  ['        """','End the docstring.'],
  ['        if not self.is_connected or self.serial_obj is None:','Reject a send when the serial connection is unavailable.'],
  ['            self.status("Not connected", "Connect TX before sending", state="error")','Report the connection failure to the GUI.'],
  ['            return False','Stop the send operation.'],
  ['        if not path.exists() or not path.is_file():','Reject a missing path or a directory.'],
  ['            self.status("File missing", str(path), state="error")','Report the invalid file path.'],
  ['            return False','Stop the send operation.'],
  ['','Separate file validation from reading.'],
  ['        data = path.read_bytes()','Read the file bytes into memory.'],
  ['        from gui_dev_v3.settings import SettingsManager','Load the TX settings manager.'],
  ['        mgr = SettingsManager("tx")','Read the transmitter settings scope.'],
  ['        user_wants_dma = bool(mgr.get("link/dma_mode", False))','Read the persisted DMA preference.'],
  ['        use_dma = user_wants_dma and self.dma_capable','Select DMA only when both the setting and firmware capability allow it.']
 ],concept:'The Settings page displays 512 bytes as its default, but the physical backend calls send_file(path) without passing chunk_bytes. This method therefore uses its 256-byte default. This is a real UI-to-controller wiring issue, not a visual detail.'}
);

// Separately verified excerpts from the newer application baseline.
codeLessons.push(...[
  {
    "id": "current-part-plan",
    "level": "CURRENT APPLICATION",
    "name": "Plan a multi-part file transfer",
    "path": "application-source/gui_dev_v3/serial/transfer_plan.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "13-20",
    "lang": "python",
    "summary": "The current application computes a bounded part size and count before sending. This does not change the 80 KiB single-part teaching lab.",
    "lines": [
      [
        "    \"\"\"Return a part size/count that obeys both ESP32 receive limits.\"\"\"",
        "Describe the function result."
      ],
      [
        "    if file_size < 0:",
        "Reject a negative file length."
      ],
      [
        "        raise ValueError(\"file_size cannot be negative\")",
        "Raise the error rather than proceeding."
      ],
      [
        "    if chunk_size < 1 or max_file_bytes < 1 or max_chunks < 1:",
        "Reject invalid limits or chunk size."
      ],
      [
        "        raise ValueError(\"chunk size and firmware limits must be positive\")",
        "Report invalid arguments."
      ],
      [
        "    part_size = min(int(max_file_bytes), int(chunk_size) * int(max_chunks))",
        "Take the stricter byte or chunk limit."
      ],
      [
        "    part_count = max(1, (int(file_size) + part_size - 1) // part_size)",
        "Round up to a part count; even an empty file produces one planned part."
      ],
      [
        "    return part_size, part_count",
        "Return both part size and number of parts."
      ]
    ],
    "concept": "The desktop planner obeys both the byte limit and the number of chunks."
  },
  {
    "id": "current-serial-buffer",
    "level": "CURRENT APPLICATION",
    "name": "Assemble bounded serial lines",
    "path": "application-source/gui_dev_v3/serial/line_buffer.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "37-56",
    "lang": "python",
    "summary": "The newer application buffers partial serial reads, emits complete nonempty lines and discards oversized records.",
    "lines": [
      [
        "        self._buffer.extend(incoming)",
        "Append incoming bytes."
      ],
      [
        "        lines: list[str] = []",
        "Start a list of complete lines."
      ],
      [
        "        while True:",
        "Process each available complete record."
      ],
      [
        "            newline = self._buffer.find(b\"\\n\")",
        "Find the next newline delimiter."
      ],
      [
        "            if newline < 0:",
        "If none exists, keep the partial record."
      ],
      [
        "                break",
        "Stop the loop until more bytes arrive."
      ],
      [
        "            raw = bytes(self._buffer[:newline])",
        "Extract the bytes preceding the delimiter."
      ],
      [
        "            del self._buffer[:newline + 1]",
        "Consume the record including the newline."
      ],
      [
        "            if len(raw) > self.max_line_bytes:",
        "Check the record length."
      ],
      [
        "                self.overflow_count += 1",
        "Count oversized records."
      ],
      [
        "                continue",
        "Skip the oversized line."
      ],
      [
        "            line = raw.rstrip(b\"\\r\").decode(\"utf-8\", errors=\"replace\").strip()",
        "Decode UTF-8, trim carriage return and whitespace."
      ],
      [
        "            if line:",
        "Only emit nonempty text."
      ],
      [
        "                lines.append(line)",
        "Store the completed message."
      ],
      [
        "",
        "Separate record processing from pending-buffer validation."
      ],
      [
        "        if len(self._buffer) > self.max_line_bytes:",
        "Check the remaining partial line against the bound."
      ],
      [
        "            self._buffer.clear()",
        "Discard oversized partial bytes."
      ],
      [
        "            self._discarding = True",
        "Ignore incoming bytes until the next newline."
      ],
      [
        "            self.overflow_count += 1",
        "Record the overflow."
      ],
      [
        "        return lines",
        "Return completed lines."
      ]
    ],
    "concept": "USB read boundaries are not message boundaries; bounded buffering protects the receiver."
  },
  {
    "id": "current-batch-blocks",
    "level": "CURRENT APPLICATION",
    "name": "Read reassembled batch parts in order",
    "path": "application-source/gui_dev_v3/logic/batch_assembler.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "38-42",
    "lang": "python",
    "summary": "The completed batch yields disk-staged parts in order using bounded reads instead of concatenating the entire file in memory.",
    "lines": [
      [
        "    def blocks(self) -> Iterator[bytes]:",
        "Define an iterator of bytes."
      ],
      [
        "        for index in range(1, self.part_count + 1):",
        "Visit one-based part indices in order."
      ],
      [
        "            with (Path(self.staging.name) / str(index)).open(\"rb\") as part:",
        "Open the corresponding staged part in binary mode."
      ],
      [
        "                while block := part.read(64 * 1024):",
        "Read at most 64 KiB at a time, stopping at end of file."
      ],
      [
        "                    yield block",
        "Yield the block to the caller."
      ]
    ],
    "concept": "Ordering and bounded memory use matter when desktop files exceed the firmware's single-part limit."
  },
  {
    "id": "current-receiver-lock",
    "level": "CURRENT APPLICATION",
    "name": "Serialize receiver database access",
    "path": "application-source/gui_dev_v3/rx/receiver_storage.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "30-45",
    "lang": "python",
    "summary": "The newer receiver storage coordinates in-process and cross-process access, including recovery before yielding the locked operation.",
    "lines": [
      [
        "@contextmanager",
        "Turn the generator into a context manager."
      ],
      [
        "def lock_state(directory: Path) -> Iterator[None]:",
        "Accept the receiver storage directory."
      ],
      [
        "    \"\"\"Serialize receiver database reads and writes across application processes.\"\"\"",
        "Document the cross-process contract."
      ],
      [
        "    with _STATE_LOCK:",
        "Acquire the in-process state lock."
      ],
      [
        "        try:",
        "Start handling directory errors."
      ],
      [
        "            directory.mkdir(parents=True, exist_ok=True)",
        "Create the storage directory if needed."
      ],
      [
        "        except OSError as exc:",
        "Catch operating-system failures."
      ],
      [
        "            raise ReceiverStorageError(f\"Could not open receiver database storage: {directory}\") from exc",
        "Wrap the failure in a receiver-specific error."
      ],
      [
        "        lock = QLockFile(str(directory / STATE_LOCK_NAME))",
        "Create a Qt file lock for the shared state."
      ],
      [
        "        if not lock.tryLock(2000):",
        "Attempt to acquire the lock with a two-second timeout."
      ],
      [
        "            raise ReceiverStorageError(f\"Receiver database storage is locked or unavailable: {directory}\")",
        "Report failure instead of continuing unsafely."
      ],
      [
        "        try:",
        "Begin the protected operation."
      ],
      [
        "            _recover_pending_restore(directory)",
        "Recover a pending restore before exposing state."
      ],
      [
        "            yield",
        "Yield control to the operation while holding the lock."
      ],
      [
        "        finally:",
        "Ensure cleanup even after an exception."
      ],
      [
        "            lock.unlock()",
        "Release the file lock."
      ]
    ],
    "concept": "Storage integrity requires coordination beyond the optical CRC."
  },
  {
    "id": "current-ber-length",
    "level": "CURRENT APPLICATION",
    "name": "Account for missing bytes in BER",
    "path": "application-source/gui_dev_v3/logic/ber_bridge.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "63-67",
    "lang": "python",
    "summary": "The current BER comparison counts missing or extra bits separately from errors in the overlapping region.",
    "lines": [
      [
        "    length_delta = len(received) - len(expected)",
        "Compute received minus expected length."
      ],
      [
        "    missing_or_extra_bits = abs(length_delta) * 8",
        "Convert the absolute length difference to a bit count."
      ],
      [
        "    strict_bit_errors = overlap_bit_errors + missing_or_extra_bits",
        "Add length errors to overlapping bit errors."
      ],
      [
        "    overlap_bits = overlap * 8",
        "Count comparable bits in the overlap."
      ],
      [
        "    strict_bits = max(len(expected), len(received)) * 8",
        "Use the longer payload as the strict denominator."
      ]
    ],
    "concept": "An apparently perfect overlap can still represent an incomplete file."
  }
]);

codeLessons.push(...[
  {
    "id": "current-batch-reject",
    "level": "CURRENT APPLICATION",
    "name": "Reject an ambiguous or invalid batch",
    "path": "application-source/gui_dev_v3/logic/batch_assembler.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "129-139",
    "lang": "python",
    "summary": "The receiver discards an incomplete group rather than retaining parts after malformed metadata makes it ambiguous.",
    "lines": [
      [
        "        def reject(message: str) -> None:",
        "Define the rejection path."
      ],
      [
        "            # A malformed fragment makes the group ambiguous; do not retain",
        "Explain why malformed input invalidates the group."
      ],
      [
        "            # previously accepted parts and accidentally complete it later.",
        "Do not allow old accepted parts to survive a malformed fragment."
      ],
      [
        "            self._discard_unlocked(group_id)",
        "Discard staged data for this group."
      ],
      [
        "            raise ValueError(message)",
        "Raise a validation error."
      ],
      [
        "",
        "Separate validation from conversion."
      ],
      [
        "        try:",
        "Attempt conversion to canonical types."
      ],
      [
        "            part_index, part_count, full_crc = int(part_index), int(part_count), int(full_crc)",
        "Normalize the index, count and whole CRC."
      ],
      [
        "            part_chunks, tid, part_data = int(part_chunks), int(tid), bytes(part_data)",
        "Normalize chunk count, transfer ID and bytes."
      ],
      [
        "        except (TypeError, ValueError, OverflowError) as exc:",
        "Catch invalid conversions."
      ],
      [
        "            reject(f\"invalid batch part metadata: {exc}\")",
        "Reject the whole ambiguous group."
      ]
    ],
    "concept": "Discarding ambiguous state prevents accidental completion from unrelated parts."
  },
  {
    "id": "current-batch-duplicate",
    "level": "CURRENT APPLICATION",
    "name": "Handle duplicate and conflicting parts",
    "path": "application-source/gui_dev_v3/logic/batch_assembler.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "169-181",
    "lang": "python",
    "summary": "The receiver compares a duplicate with the existing staged bytes and chunk count. An identical part is tolerated; a conflict invalidates the group.",
    "lines": [
      [
        "        staged_part = Path(batch.staging.name) / str(part_index)",
        "Choose a staging path from the validated part index."
      ],
      [
        "        try:",
        "Begin the protected staging operation."
      ],
      [
        "            if part_index in batch.chunks:",
        "Check if this part index is already stored."
      ],
      [
        "                if batch.chunks[part_index] != part_chunks or staged_part.read_bytes() != part_data:",
        "Compare both chunk count and staged bytes."
      ],
      [
        "                    reject(\"conflicting duplicate batch part; group discarded\")",
        "Reject conflicting duplicates and discard the group."
      ],
      [
        "                batch.last_seen = current",
        "Refresh the time for an identical duplicate."
      ],
      [
        "                return None",
        "Do not return a completed batch from a duplicate."
      ],
      [
        "            if batch.total_bytes + len(part_data) > self.max_batch_bytes:",
        "Check the total staged byte budget."
      ],
      [
        "                reject(\"batch exceeds configured byte limit\")",
        "Reject a batch that would exceed its limit."
      ],
      [
        "            staged_part.write_bytes(part_data)",
        "Stage the accepted part on disk."
      ],
      [
        "        except OSError:",
        "Handle storage failure."
      ],
      [
        "            self._discard_unlocked(group_id)",
        "Discard the group's staged data."
      ],
      [
        "            raise",
        "Propagate the storage error."
      ]
    ],
    "concept": "Repeated transmission must not silently replace previously accepted bytes."
  },
  {
    "id": "current-batch-complete",
    "level": "CURRENT APPLICATION",
    "name": "Finish only after every part arrives",
    "path": "application-source/gui_dev_v3/logic/batch_assembler.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "183-195",
    "lang": "python",
    "summary": "The receiver records part metadata, updates totals, and returns a CompletedBatch only after all expected parts are staged.",
    "lines": [
      [
        "        if part_index == 1:",
        "When part one arrives, record its start time."
      ],
      [
        "            batch.started_monotonic = started_monotonic",
        "Retain the start timestamp."
      ],
      [
        "        batch.chunks[part_index] = part_chunks",
        "Record the chunk count by part index."
      ],
      [
        "        batch.tids[part_index] = tid",
        "Record the firmware transfer ID for the part."
      ],
      [
        "        batch.total_bytes += len(part_data)",
        "Increase the staged byte count."
      ],
      [
        "        batch.last_seen = current",
        "Refresh the group's time."
      ],
      [
        "        if len(batch.chunks) != part_count:",
        "Compare the number of stored indices with the expected count."
      ],
      [
        "            return None",
        "Return without completing if any part is missing."
      ],
      [
        "        self._pending.pop(group_id, None)",
        "Detach the completed batch from pending state."
      ],
      [
        "        return CompletedBatch(",
        "Create the completed batch record."
      ],
      [
        "            filename, full_crc, batch.staging, part_count, batch.total_bytes,",
        "Pass the filename, expected whole CRC, staging and sizes."
      ],
      [
        "            sum(batch.chunks.values()), batch.tids[part_count], batch.started_monotonic,",
        "Include combined chunk count, final part transfer ID and start time."
      ],
      [
        "        )",
        "Close the completed record."
      ]
    ],
    "concept": "Completion depends on all distinct one-based part indices, not arrival order."
  },
  {
    "id": "current-serial-discard",
    "level": "CURRENT APPLICATION",
    "name": "Recover after a serial line overflow",
    "path": "application-source/gui_dev_v3/serial/line_buffer.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "29-35",
    "lang": "python",
    "summary": "If a partial message exceeded the buffer limit, the next read is discarded until a newline marks the end of the oversized message.",
    "lines": [
      [
        "        incoming = data",
        "Keep the new bytes as incoming data."
      ],
      [
        "        if self._discarding:",
        "Check whether an oversized line is being discarded."
      ],
      [
        "            newline = incoming.find(b\"\\n\")",
        "Find the next newline."
      ],
      [
        "            if newline < 0:",
        "Check whether recovery is possible in this read."
      ],
      [
        "                return []",
        "Discard the entire read when no newline exists."
      ],
      [
        "            incoming = incoming[newline + 1:]",
        "Keep only the bytes after the delimiter."
      ],
      [
        "            self._discarding = False",
        "Resume normal line processing."
      ]
    ],
    "concept": "A newline is a recovery boundary, not a USB packet boundary."
  },
  {
    "id": "current-storage-replace",
    "level": "CURRENT APPLICATION",
    "name": "Write receiver JSON through a staged file",
    "path": "application-source/gui_dev_v3/rx/receiver_storage.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "96-107",
    "lang": "python",
    "summary": "The receiver refuses to replace symbolic links and uses a staged write followed by os.replace, with cleanup in a finally block.",
    "lines": [
      [
        "def write_json(target: Path, data: object) -> None:",
        "Expose the JSON write operation."
      ],
      [
        "    if target.is_symlink():",
        "Reject a symbolic-link destination."
      ],
      [
        "        raise ReceiverStorageError(f\"Refusing to replace a symbolic link: {target}\")",
        "Report the refusal explicitly."
      ],
      [
        "    _write_bytes(target, _json_bytes(data))",
        "Serialize JSON and pass bytes to the storage primitive."
      ],
      [
        "",
        "Separate the public operation from byte-level writing."
      ],
      [
        "",
        "Blank source line separating functions."
      ],
      [
        "def _write_bytes(target: Path, data: bytes) -> None:",
        "Define the byte-write helper."
      ],
      [
        "    staged = _stage(target, data)",
        "Create a staged file."
      ],
      [
        "    try:",
        "Enter the protected replacement operation."
      ],
      [
        "        os.replace(staged, target)",
        "Replace the target with the staged file."
      ],
      [
        "    finally:",
        "Ensure cleanup after success or failure."
      ],
      [
        "        _remove_temporary(staged)",
        "Remove the staged path if it remains."
      ]
    ],
    "concept": "Optical validation and filesystem persistence are separate concerns."
  }
]);

codeLessons.push({
  "id": "tx-polarity",
  "level": "FIRMWARE · TX",
  "name": "Map logical light to GPIO and idle levels",
  "path": "firmware/tx/tx.ino",
  "ref": "411f183a8592d8285118f613bb4909c5bbd9d3cc",
  "range": "116-120",
  "lang": "cpp",
  "summary": "The TX firmware separates logical optical state from the electrical level required by the driver.",
  "lines": [
    [
      "int levelForLight(bool lightOn) { return activeLowDriver ? (lightOn ? LOW : HIGH) : (lightOn ? HIGH : LOW); }",
      "Map the intended optical state to the GPIO level according to the configured active-low flag."
    ],
    [
      "int lineOneLevel() { return levelForLight(true); }",
      "A logical one requests light on."
    ],
    [
      "int lineZeroLevel() { return levelForLight(false); }",
      "A logical zero requests light off."
    ],
    [
      "int idleLevel() { return levelForLight(idleOn); }",
      "Idle uses the separate idleOn configuration."
    ],
    [
      "void applyIdleLevel() { digitalWrite(TX_PIN, idleLevel()); }",
      "Write the mapped idle level to the transmitter GPIO."
    ]
  ],
  "concept": "An active-low driver reverses the GPIO mapping, not the meaning of the encoded symbol. Idle illumination is independently configured."
});

// Newer desktop behavior; keep the original teaching snapshot intact.
codeLessons.push(...[
  {
    "id": "current-tx-settings-apply",
    "level": "CURRENT APPLICATION",
    "name": "Apply TX hardware settings through the capability gate",
    "path": "application-source/gui_dev_v3/tx/settings.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "467-490",
    "lang": "python",
    "summary": "The newer TX Apply handler delegates to a gated state helper and reports whether the hardware commands were sent. A successful send is not proof that every hardware setting took effect.",
    "lines": [
      [
        "        # Use the gated helper so DMA_MODE/PREAMBLE/CARRIER are only sent",
        "Explain why firmware capability matters."
      ],
      [
        "        # to DMA-capable firmware. Sending them to tx_non_dma.ino causes",
        "Name DMA-capability-dependent settings."
      ],
      [
        "        # 'TX_ERROR: unknown command' which disrupts the non-DMA blinking.",
        "Describe the risk of unsupported commands."
      ],
      [
        "        applied = self._state.apply_link_settings_from_ui(",
        "Delegate to the TX app-state helper."
      ],
      [
        "            freq=freq,",
        "Pass the frequency setting."
      ],
      [
        "            preamble=preamble,",
        "Pass the preamble setting."
      ],
      [
        "            gap=gap,",
        "Pass the inter-chunk gap."
      ],
      [
        "            fgap=fgap,",
        "Pass the frame gap."
      ],
      [
        "            active_low=active_low,",
        "Pass the requested driver polarity."
      ],
      [
        "            idle_on=idle_on,",
        "Pass the requested idle optical state."
      ],
      [
        "            intensity=intensity,",
        "Pass the intensity setting."
      ],
      [
        "            quiet=quiet,",
        "Pass the quiet preference."
      ],
      [
        "            dma_mode=dma_mode,",
        "Pass the DMA preference."
      ],
      [
        "        )",
        "Finish the helper call."
      ],
      [
        "        from PySide6.QtWidgets import QMessageBox",
        "Import the Qt message box."
      ],
      [
        "        if applied:",
        "Check the helper result."
      ],
      [
        "            QMessageBox.information(self, \"TX Settings\", \"Hardware settings were sent to the transmitter.\")",
        "Report that settings were sent, not measured."
      ],
      [
        "        else:",
        "Handle an unsuccessful apply."
      ],
      [
        "            QMessageBox.warning(",
        "Open a warning message."
      ],
      [
        "                self,",
        "Use the current page as parent."
      ],
      [
        "                \"TX Settings Not Applied\",",
        "Label the failure."
      ],
      [
        "                \"The transmitter is not connected or a serial write failed. \"",
        "Identify disconnection or serial write failure."
      ],
      [
        "                \"Check the TX connection and reapply the settings.\",",
        "Suggest checking the connection and retrying."
      ],
      [
        "            )",
        "Finish the warning."
      ]
    ],
    "concept": "The GUI must not send DMA-only settings blindly to a non-DMA transmitter."
  },
  {
    "id": "current-rx-settings-order",
    "level": "CURRENT APPLICATION",
    "name": "Send RX settings in order and stop on failure",
    "path": "application-source/gui_dev_v3/rx/settings.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "526-558",
    "lang": "python",
    "summary": "The newer receiver sends configuration commands sequentially. VREF_SET is last among configuration writes because the reference filter can settle slowly; optional calibration follows only if all writes succeed. This is a host-side write check, not a firmware acknowledgement guarantee.",
    "lines": [
      [
        "        # Keep the established command order. In particular, VREF_SET stays",
        "Explain the ordering contract."
      ],
      [
        "        # last among configuration commands because firmware may block while",
        "Identify why VREF_SET is delayed."
      ],
      [
        "        # the reference filter settles. Stop immediately if the serial write",
        "Require stopping after write failure."
      ],
      [
        "        # fails so we never report a successful apply after a partial send.",
        "Avoid a false success message."
      ],
      [
        "        commands = [",
        "Create the ordered command list."
      ],
      [
        "            f\"FREQ={freq}\\n\",",
        "Send the requested frequency."
      ],
      [
        "            f\"PREAMBLE={preamble}\\n\",",
        "Send preamble setting."
      ],
      [
        "            f\"PHASE={phase}\\n\",",
        "Send sampling phase."
      ],
      [
        "            f\"MAJ={1 if maj else 0}\\n\",",
        "Encode majority preference as 0 or 1."
      ],
      [
        "            f\"REPORT={1 if rep else 0}\\n\",",
        "Encode report preference."
      ],
      [
        "            f\"INVERT={1 if inv else 0}\\n\",",
        "Encode inversion preference; handling depends on firmware capability."
      ],
      [
        "            f\"VREF_MARGIN={vref_margin}\\n\",",
        "Send reference margin."
      ],
      [
        "            f\"VREF_PWM_FS={vref_pwm}\\n\",",
        "Send PWM full-scale setting."
      ],
      [
        "            f\"VREF_SETTLE_MS={vref_settle}\\n\",",
        "Send reference settling time."
      ],
      [
        "            \"VREF_MODE=AUTO\\n\" if vref_auto else \"VREF_MODE=MANUAL\\n\",",
        "Choose automatic or manual reference mode."
      ],
      [
        "            f\"VREF_SET={vref_set}\\n\",",
        "Send the reference target last."
      ],
      [
        "        ]",
        "Finish constructing the list."
      ],
      [
        "        for command in commands:",
        "Iterate in the established order."
      ],
      [
        "            if not self._state.send_firmware_command(command):",
        "Stop if a host serial write fails."
      ],
      [
        "                self._show_toast(",
        "Open a failure notification."
      ],
      [
        "                    f\"Could not apply settings: serial write failed at {command.strip()}. \"",
        "Identify the failed command."
      ],
      [
        "                    \"Check the RX connection and reapply.\"",
        "Suggest reconnecting and reapplying."
      ],
      [
        "                )",
        "Close the notification."
      ],
      [
        "                return",
        "Exit without sending subsequent commands."
      ],
      [
        "",
        "Separate the optional calibration step."
      ],
      [
        "        if vref_auto and not self._state.send_firmware_command(\"VREF_CAL\\n\"):",
        "In auto mode, try sending VREF_CAL."
      ],
      [
        "            self._show_toast(",
        "Open a calibration-specific warning."
      ],
      [
        "                \"Settings were sent, but VREF_CAL could not be sent. \"",
        "Distinguish sent settings from unsent calibration."
      ],
      [
        "                \"Check the RX connection and retry calibration.\"",
        "Suggest retrying calibration."
      ],
      [
        "            )",
        "Close the warning."
      ],
      [
        "            return",
        "Exit without declaring success."
      ],
      [
        "",
        "Separate successful completion."
      ],
      [
        "        self._show_toast(\"Hardware settings sent to receiver\")",
        "Report that commands were sent."
      ]
    ],
    "concept": "A partial serial write sequence is not an atomic transaction. Earlier commands may already have been sent before a later one fails."
  },
  {
    "id": "current-signal-history",
    "level": "CURRENT APPLICATION",
    "name": "Build a bounded receiver telemetry history",
    "path": "application-source/gui_dev_v3/rx/signal_page.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "539-568",
    "lang": "python",
    "summary": "The newer Signal page clears stale history when disconnected or when the signal is empty. It limits sample appends by elapsed monotonic time and keeps the latest 60 values per history. These are backend PVo, Vref and margin values, not raw bit-rate OOK samples.",
    "lines": [
      [
        "        if not state.serial_connected or _is_empty(state.signal):",
        "Require a connected receiver and nonempty signal state."
      ],
      [
        "            self._pvo_hist.clear()",
        "Clear previous PVo values."
      ],
      [
        "            self._vref_hist.clear()",
        "Clear previous reference values."
      ],
      [
        "            self._margin_hist.clear()",
        "Clear previous margin values."
      ],
      [
        "            self._signal_waveform.clear_data()",
        "Clear the displayed waveform."
      ],
      [
        "            self._last_sample_monotonic = None",
        "Reset sample-time tracking."
      ],
      [
        "            self._waveform_start_monotonic = None",
        "Reset the history time origin."
      ],
      [
        "            return",
        "Do not append a disconnected sample."
      ],
      [
        "",
        "Separate the invalid-state path."
      ],
      [
        "        now = time.monotonic()",
        "Read a monotonic clock."
      ],
      [
        "        if (",
        "Check whether an earlier sample exists."
      ],
      [
        "            self._last_sample_monotonic is not None",
        "Use the last recorded sample time."
      ],
      [
        "            and (now - self._last_sample_monotonic) * 1000 < self._sample_interval_ms",
        "Skip if the configured interval has not elapsed."
      ],
      [
        "        ):",
        "Finish the interval check."
      ],
      [
        "            return",
        "Return without appending."
      ],
      [
        "",
        "Separate the append path."
      ],
      [
        "        if self._waveform_start_monotonic is None:",
        "Initialize the time origin on the first sample."
      ],
      [
        "            self._waveform_start_monotonic = now",
        "Set that origin to the current time."
      ],
      [
        "        elapsed = now - self._waveform_start_monotonic",
        "Compute elapsed time for the chart."
      ],
      [
        "        sig = state.signal",
        "Read the current backend signal state."
      ],
      [
        "        self._signal_waveform.add_sample(",
        "Append the backend values to the waveform widget."
      ],
      [
        "            sig.pvo, sig.vref, sig.margin, elapsed_time=elapsed",
        "Pass PVo, Vref, margin and elapsed time."
      ],
      [
        "        )",
        "Finish the widget call."
      ],
      [
        "        self._pvo_hist.append(sig.pvo)",
        "Append PVo to the history."
      ],
      [
        "        self._vref_hist.append(sig.vref)",
        "Append Vref to the history."
      ],
      [
        "        self._margin_hist.append(sig.margin)",
        "Append margin to the history."
      ],
      [
        "        for history in (self._pvo_hist, self._vref_hist, self._margin_hist):",
        "Apply the bound to each history."
      ],
      [
        "            if len(history) > 60:",
        "Check whether the history exceeds 60 entries."
      ],
      [
        "                del history[:-60]",
        "Drop all but the newest 60 values."
      ],
      [
        "        self._last_sample_monotonic = now",
        "Remember the append time."
      ]
    ],
    "concept": "Telemetry visualization must distinguish a sampled voltage trend from an oscilloscope capture of individual optical symbols."
  },
  {
    "id": "current-inspect-reference",
    "level": "CURRENT APPLICATION",
    "name": "Load a receiver reference file safely",
    "path": "application-source/gui_dev_v3/rx/inspect_page.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "465-477",
    "lang": "python",
    "summary": "The receiver Inspect page lets the user choose the expected file for Method 2 comparison and shows a warning when file loading raises an operating-system error.",
    "lines": [
      [
        "    def _on_inspect_load_ref(self) -> None:",
        "Define the reference-load click handler."
      ],
      [
        "        filepath, _ = QFileDialog.getOpenFileName(self, \"Load Expected Reference File\", \"\", \"All Files (*)\")",
        "Open the file selection dialog."
      ],
      [
        "        if filepath:",
        "Proceed only if a path was selected."
      ],
      [
        "            state = self._get_state()",
        "Retrieve the receiver app state."
      ],
      [
        "            if state:",
        "Require the state object."
      ],
      [
        "                try:",
        "Start the guarded file-load operation."
      ],
      [
        "                    state.load_expected_file(filepath)",
        "Delegate reference loading to state."
      ],
      [
        "                except OSError as exc:",
        "Handle file access errors."
      ],
      [
        "                    QMessageBox.warning(",
        "Open a warning."
      ],
      [
        "                        self,",
        "Use this page as parent."
      ],
      [
        "                        \"Reference File Unavailable\",",
        "Identify the reference-file failure."
      ],
      [
        "                        f\"The selected file could not be loaded for Method 2 comparison.\\\\n\\\\n{exc}\",",
        "Show the error in the Method 2 context."
      ],
      [
        "                    )",
        "Finish the warning."
      ]
    ],
    "concept": "The expected reference is separate from the received file. Choosing a reference is not proof of successful reception."
  },
  {
    "id": "current-inspect-bytes",
    "level": "CURRENT APPLICATION",
    "name": "Choose which bytes the receiver inspector displays",
    "path": "application-source/gui_dev_v3/rx/inspect_page.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "634-650",
    "lang": "python",
    "summary": "The Byte Explorer guards the selected chunk index, uses received bytes when present and otherwise falls back to expected bytes, then resizes its table. Displayed bytes therefore do not always originate from a received optical payload.",
    "lines": [
      [
        "    def _populate_byte_explorer(self, index: int) -> None:",
        "Define the selected-chunk viewer update."
      ],
      [
        "        \"\"\"Populate the byte explorer table for the selected chunk.\"\"\"",
        "Describe the table operation."
      ],
      [
        "        if index < 0 or index >= len(self._current_chunks):",
        "Reject an invalid chunk index."
      ],
      [
        "            self.byte_table.setRowCount(0)",
        "Clear the table when no valid chunk is selected."
      ],
      [
        "            return",
        "Return without indexing the list."
      ],
      [
        "",
        "Separate the selection guard."
      ],
      [
        "        chunk = self._current_chunks[index]",
        "Retrieve the selected chunk record."
      ],
      [
        "        data = chunk.received if chunk.received else chunk.expected",
        "Prefer received bytes; otherwise use expected bytes."
      ],
      [
        "        ",
        "Separate the source selection from table rendering."
      ],
      [
        "        self.byte_table.blockSignals(True)",
        "Temporarily suppress table signals."
      ],
      [
        "        if self.byte_table.rowCount() != len(data):",
        "Compare the existing row count."
      ],
      [
        "            self.byte_table.setRowCount(len(data))",
        "Resize the table to the selected byte count."
      ],
      [
        "",
        "Separate table preparation from row rendering."
      ],
      [
        "        for i, val in enumerate(data):",
        "Enumerate each byte and its index."
      ],
      [
        "            # Offset",
        "Begin the offset column."
      ],
      [
        "            offset_item = self.byte_table.item(i, 0)",
        "Look up the current offset cell."
      ],
      [
        "            offset_txt = f\"+0x{i:02X}\"",
        "Format the byte offset in hexadecimal."
      ]
    ],
    "concept": "A viewer can show reference bytes even when no received bytes are available. Inspect the provenance before interpreting the displayed hex values."
  }
]);

codeLessons.push(...[
  {
    "id": "current-tx-state-apply",
    "name": "Guard TX Apply and separate simulation from physical writes",
    "level": "CURRENT APPLICATION",
    "path": "application-source/gui_dev_v3/tx_app_state.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "275-294",
    "lang": "python",
    "summary": "The newer state helper updates simulator parameters in simulated mode. Physical Apply requires an idle connected controller, delegates link configuration, and sends intensity only if that succeeds.",
    "lines": [
      [
        "        if mode == \"simulated\":",
        "Choose the simulation branch."
      ],
      [
        "            self.update_simulation_params(",
        "Update simulator settings."
      ],
      [
        "                symbol_hz=freq,",
        "Pass the frequency."
      ],
      [
        "                preamble_bits=preamble,",
        "Pass the preamble length."
      ],
      [
        "                post_frame_idle_ms=gap,",
        "Pass the final-frame idle gap."
      ],
      [
        "                frame_gap_ms=fgap,",
        "Pass the per-frame gap."
      ],
      [
        "                active_low=active_low,",
        "Pass driver polarity."
      ],
      [
        "                idle_on=idle_on,",
        "Pass the idle state."
      ],
      [
        "                cal_intensity_pct=intensity,",
        "Pass calibration intensity."
      ],
      [
        "                quiet_mode=quiet,",
        "Pass quiet mode."
      ],
      [
        "            )",
        "Finish simulation parameter updates."
      ],
      [
        "            return True",
        "Return success for this local simulator update."
      ],
      [
        "        if physical is None or getattr(physical, \"is_transmitting\", False):",
        "Reject a missing or transmitting physical backend."
      ],
      [
        "            return False",
        "Return failure."
      ],
      [
        "        ctrl = getattr(physical, \"_controller\", None)",
        "Find the physical backend controller."
      ],
      [
        "        if ctrl is None or not ctrl.is_connected:",
        "Require a connected controller."
      ],
      [
        "            return False",
        "Return failure for missing or disconnected controller."
      ],
      [
        "        if not ctrl.apply_4b5b_settings(freq=freq, gap=gap, fgap=fgap, active_low=active_low, idle_on=idle_on, quiet=quiet):",
        "Apply link settings through the controller."
      ],
      [
        "            return False",
        "Stop if the link settings write sequence failed."
      ],
      [
        "        return physical.send_command(f\"INTENSITY={intensity}\")",
        "Send intensity only after link configuration succeeds."
      ]
    ],
    "concept": "Simulation success is not evidence that hardware was configured; disconnected or busy physical TX is rejected."
  },
  {
    "id": "current-tx-controller-gate",
    "name": "Gate DMA-only serial commands and stop on write failure",
    "level": "CURRENT APPLICATION",
    "path": "application-source/gui_dev_v3/serial/controllers.py",
    "ref": "e79b4d19eb1f7c5248983bdfda954695b4685a96",
    "range": "148-166",
    "lang": "python",
    "summary": "The controller reads the persisted DMA preference but adds DMA_MODE, PREAMBLE and CARRIER only if the connected firmware is DMA-capable. It then sends commands in order and reports a serial write failure.",
    "lines": [
      [
        "        # Gate DMA-only commands to DMA-capable firmware only",
        "State the capability boundary."
      ],
      [
        "        if self.dma_capable:",
        "Check detected DMA capability."
      ],
      [
        "            commands.append(f\"DMA_MODE={1 if dma_mode else 0}\")",
        "Encode the persisted DMA preference."
      ],
      [
        "            preamble_bits = int(mgr.get(\"link/preamble_bits\", 64))",
        "Read the persisted preamble length."
      ],
      [
        "            carrier_hz    = int(mgr.get(\"link/carrier_hz\", 30000))",
        "Read the persisted carrier frequency."
      ],
      [
        "            commands.append(f\"PREAMBLE={preamble_bits}\")",
        "Append the preamble command."
      ],
      [
        "            commands.append(f\"CARRIER={carrier_hz}\")",
        "Append the carrier command."
      ],
      [
        "",
        "Separate gated commands from common configuration query."
      ],
      [
        "        commands.append(\"CONFIG?\")",
        "Append CONFIG? for the controller."
      ],
      [
        "        for cmd in commands:",
        "Iterate over each command."
      ],
      [
        "            if cmd == \"CONFIG?\":",
        "Check for the configuration query."
      ],
      [
        "                self._stream_timing = (freq, gap, fgap)",
        "Update local stream timing before this query."
      ],
      [
        "            if not self.send_line(cmd):",
        "Test the serial write result."
      ],
      [
        "                self.status(",
        "Start failure reporting."
      ],
      [
        "                    \"Settings apply failed\",",
        "Identify the failed Apply."
      ],
      [
        "                    f\"Serial write failed at {cmd}\",",
        "Name the failed command."
      ],
      [
        "                    state=\"error\",",
        "Mark an error state."
      ],
      [
        "                )",
        "Finish the status call."
      ],
      [
        "                return False",
        "Return failure immediately."
      ]
    ],
    "concept": "Capability and preference are separate inputs; do not infer firmware support from a UI toggle."
  }
]);
