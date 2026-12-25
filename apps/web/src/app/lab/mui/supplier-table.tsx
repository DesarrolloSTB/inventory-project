"use client";

import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Skeleton from "@mui/material/Skeleton";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import type { Page, Supplier } from "@inventory/schemas";
import { useQuery } from "@tanstack/react-query";
import { ApiError, getJson } from "@/lib/api-client";
import { errorMessage } from "@/lib/error-message";

const COLUMNS = ["Name", "RUC", "Email", "Phone"];

export function SupplierRows({ suppliers }: { suppliers: Supplier[] }) {
  if (suppliers.length === 0) {
    return (
      <TableRow>
        <TableCell colSpan={COLUMNS.length}>There are no suppliers yet.</TableCell>
      </TableRow>
    );
  }

  return suppliers.map((supplier) => (
    <TableRow key={supplier.id} hover>
      <TableCell component="th" scope="row">
        {supplier.name}
      </TableCell>
      <TableCell>{supplier.ruc ?? "Not set"}</TableCell>
      <TableCell>{supplier.email ?? "Not set"}</TableCell>
      <TableCell>{supplier.phone ?? "Not set"}</TableCell>
    </TableRow>
  ));
}

export function SupplierTable() {
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ["suppliers"],
    queryFn: () => getJson<Page<Supplier>>("/api/suppliers"),
    // Asking again does not help when the user has no session.
    retry: (failures, reason) => failures < 1 && !(reason instanceof ApiError && reason.status === 401),
  });

  if (error) {
    // The list is private (RF-02): it needs the session of IP-37.
    const signedOut = error instanceof ApiError && error.status === 401;
    return (
      <Alert
        severity={signedOut ? "info" : "error"}
        action={<Button sx={{ whiteSpace: "nowrap" }} onClick={() => refetch()}>Try again</Button>}
      >
        <AlertTitle>{signedOut ? "The supplier list is private" : "The suppliers could not be loaded"}</AlertTitle>
        {errorMessage(error)}
      </Alert>
    );
  }

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table aria-label="Suppliers" aria-busy={isPending}>
        <TableHead>
          <TableRow>
            {COLUMNS.map((column) => (
              <TableCell key={column}>{column}</TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {isPending ? (
            <TableRow>
              <TableCell colSpan={COLUMNS.length}>
                <Skeleton aria-label="Loading suppliers" />
              </TableCell>
            </TableRow>
          ) : (
            <SupplierRows suppliers={data.items} />
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
