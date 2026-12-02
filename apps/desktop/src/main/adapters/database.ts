import Sqlite from 'better-sqlite3'
import { z } from 'zod'
import type { Database } from '@margin/services/ports'

export function openDatabase(path: string): Database {
	const db = new Sqlite(path, { readonly: true, fileMustExist: true })
	const statements = new Map<string, Sqlite.Statement>()
	const prepare = (sql: string) => {
		let statement = statements.get(sql)
		if (!statement) statements.set(sql, (statement = db.prepare(sql)))
		return statement
	}
	return {
		get: async (sql, params = []) => prepare(sql).get(...params),
		all: async (sql, params = []) => prepare(sql).all(...params),
		userVersion: async () => z.number().parse(db.pragma('user_version', { simple: true })),
		close: async () => {
			statements.clear()
			db.close()
		},
	}
}
