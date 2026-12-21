//
// Copyright (c) 2026 IndustryFusion Foundation
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
//

import { useTranslation } from "next-i18next";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { Dispatch, SetStateAction } from "react";


interface DeleteDialogProps {
    deleteDialog: boolean;
    setDeleteDialog: Dispatch<SetStateAction<boolean>>;
    handleDelete?: () => void;
    deleteItemName?: string;
}

const DeleteDialog: React.FC<DeleteDialogProps> = ({ deleteDialog, setDeleteDialog, handleDelete, deleteItemName }) => {
    const { t } = useTranslation(['overview', 'reactflow']); 
    const header = () => <h3>{t('overview:confirmation')}</h3>
    return (
        <>
            <Dialog
            style={{width:"600px"}}
                visible={deleteDialog}
                onHide={() => setDeleteDialog(false)}
                header={header}
                draggable={false}
                resizable={false}
            >
                <div className="mb-6">
                    <span>{t('reactflow:confirmDelete')}</span>
                    <span style={{ textTransform: "capitalize", fontWeight: "bold" }}> {deleteItemName}</span>
                </div>


                <div className="flex justify-content-end">
                    <Button
                        label={t('yes')}
                        icon="pi pi-check"
                        className="mr-2"
                        onClick={handleDelete}
                    >
                    </Button>
                    <Button
                        label={t('no')}
                        icon="pi pi-times"
                        severity="danger" outlined
                        className="ml-3"
                        onClick={() => setDeleteDialog(false)}
                    ></Button>
                </div>

            </Dialog>
        </>
    )
}

export default DeleteDialog;